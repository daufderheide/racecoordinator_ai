import { DOCUMENT } from "@angular/common";
import { Inject, Injectable, isDevMode, OnDestroy } from "@angular/core";
import { BehaviorSubject, interval, Observable, of, Subscription } from "rxjs";
import { catchError, map, switchMap, timeout } from "rxjs/operators";
import { ConverterCache } from "@app/converters/converter_cache";
import { DataService } from "@app/data.service";
import { CustomUiService } from "@app/services/custom-ui.service";
import { TranslationService } from "@app/services/translation.service";
import { CLIENT_VERSION_BUILD } from "@app/version";

import { LoggerService } from "./logger.service";

export enum ConnectionState {
  CONNECTED = "CONNECTED",
  DISCONNECTED = "DISCONNECTED",
  RECONNECTING = "RECONNECTING",
}

@Injectable({
  providedIn: "root",
})
export class ConnectionMonitorService implements OnDestroy {
  private connectionStateSubject = new BehaviorSubject<ConnectionState>(
    ConnectionState.CONNECTED,
  );
  public connectionState$ = this.connectionStateSubject.asObservable();

  public get currentState(): ConnectionState {
    return this.connectionStateSubject.value;
  }

  private monitoringSubscription: Subscription | null = null;
  private databaseStatusSubscription: Subscription | null = null;
  private databaseChannel: BroadcastChannel | null = null;
  private readonly CHECK_INTERVAL_MS = 5000;
  private readonly VERSION_RELOAD_GUARD_KEY = "rc_version_reload_attempted";
  private readonly DB_BROADCAST_CHANNEL = "rc_database_changes";
  private initialDatabaseGeneration: number | null = null;
  private get timeoutMs(): number {
    return (window as any)?.isPlaywright ? 15000 : 3000;
  }

  constructor(
    @Inject(DOCUMENT) private document: Document,
    private dataService: DataService,
    private logger: LoggerService,
  ) {}

  ngOnDestroy() {
    this.stopMonitoring();
    if (this.databaseStatusSubscription) {
      this.databaseStatusSubscription.unsubscribe();
      this.databaseStatusSubscription = null;
    }
    if (this.databaseChannel) {
      this.databaseChannel.close();
      this.databaseChannel = null;
    }
  }

  /**
   * Starts listening for cross-tab or server-side database changes.
   */
  initDatabaseChangeListener(): void {
    if (
      typeof BroadcastChannel !== "undefined" &&
      !this.databaseChannel &&
      !(window as any)?.isPlaywright
    ) {
      this.databaseChannel = new BroadcastChannel(this.DB_BROADCAST_CHANNEL);
      this.databaseChannel.onmessage = (event) => {
        if (event?.data?.type === "database_changed") {
          this.logger.info(
            `Database changed in another tab (${event.data.databaseName}). Reloading...`,
          );
          ConverterCache.clearAll();
          CustomUiService.clearSnapshot();
          TranslationService.clearSnapshot();
          this.document.location?.reload();
        }
      };
    }

    if (
      !this.databaseStatusSubscription &&
      this.dataService?.socketConnected$
    ) {
      this.databaseStatusSubscription =
        this.dataService.socketConnected$.subscribe((connected) => {
          if (connected) {
            this.checkDatabaseGeneration();
          }
        });
    }
  }

  /**
   * Notifies other tabs that the active database was switched/reset locally,
   * and updates the local database generation baseline so this tab does not reload.
   */
  notifyLocalDatabaseChanged(databaseName: string): void {
    this.acknowledgeDatabaseChange();
    if (typeof BroadcastChannel !== "undefined") {
      try {
        const channel =
          this.databaseChannel ||
          new BroadcastChannel(this.DB_BROADCAST_CHANNEL);
        channel.postMessage({
          type: "database_changed",
          databaseName,
        });
        if (!this.databaseChannel) {
          channel.close();
        }
      } catch {
        // Ignore BroadcastChannel errors
      }
    }
  }

  /**
   * Refreshes the recorded server database generation without triggering a reload.
   */
  acknowledgeDatabaseChange(): void {
    const status$ =
      typeof this.dataService?.getServerStatus === "function"
        ? this.dataService.getServerStatus()
        : undefined;
    if (!status$) {
      return;
    }
    status$
      .pipe(
        timeout(this.timeoutMs),
        catchError(() => of(null)),
      )
      .subscribe((status) => {
        if (status && typeof status.databaseGeneration === "number") {
          this.initialDatabaseGeneration = status.databaseGeneration;
        }
      });
  }

  checkDatabaseGeneration(): void {
    const status$ =
      typeof this.dataService?.getServerStatus === "function"
        ? this.dataService.getServerStatus()
        : undefined;
    if (!status$) {
      return;
    }
    status$
      .pipe(
        timeout(this.timeoutMs),
        catchError(() => of(null)),
      )
      .subscribe((status) => {
        if (!status || typeof status.databaseGeneration !== "number") {
          return;
        }
        if (this.initialDatabaseGeneration === null) {
          this.initialDatabaseGeneration = status.databaseGeneration;
          return;
        }
        if (status.databaseGeneration !== this.initialDatabaseGeneration) {
          this.logger.info(
            `Server database generation changed from ${this.initialDatabaseGeneration} to ${status.databaseGeneration}. Reloading...`,
          );
          this.initialDatabaseGeneration = status.databaseGeneration;
          ConverterCache.clearAll();
          CustomUiService.clearSnapshot();
          TranslationService.clearSnapshot();
          this.document.location?.reload();
        }
      });
  }

  /**
   * Starts periodic connection checks.
   */
  startMonitoring() {
    this.initDatabaseChangeListener();
    if (this.monitoringSubscription) {
      return;
    }

    this.monitoringSubscription = interval(this.CHECK_INTERVAL_MS)
      .pipe(
        switchMap(() => {
          this.checkDatabaseGeneration();
          return this.checkConnection();
        }),
      )
      .subscribe();
  }

  /**
   * Stops periodic connection checks.
   */
  stopMonitoring() {
    if (this.monitoringSubscription) {
      this.monitoringSubscription.unsubscribe();
      this.monitoringSubscription = null;
    }
  }

  private hasInitialConnectionBeenEstablished = false;
  private initialServerVersion: string | null = null;

  /**
   * Manually check connection status.
   * Returns observable that completes with true (connected) or false (disconnected).
   * Also updates the shared state.
   */
  checkConnection(): Observable<boolean> {
    return this.dataService.getServerVersion().pipe(
      timeout(this.timeoutMs),
      map((version: string) => {
        if (this.initialServerVersion === null) {
          this.initialServerVersion = version;
          if (this.isVersionMismatchReloadNeeded(version)) {
            this.logger.warn(
              `Client version (${CLIENT_VERSION_BUILD}) does not match server version (${version}). Reloading...`,
            );
            this.document.location?.reload();
          }
        } else if (
          this.initialServerVersion !== version &&
          this.hasInitialConnectionBeenEstablished
        ) {
          this.logger.info(
            `Server version changed from ${this.initialServerVersion} to ${version}. Reloading...`,
          );
          this.initialServerVersion = version;
          this.document.location?.reload();
        }

        if (this.connectionStateSubject.value !== ConnectionState.CONNECTED) {
          this.logger.info("Connection restored!");
          this.connectionStateSubject.next(ConnectionState.CONNECTED);
          if (this.hasInitialConnectionBeenEstablished) {
            this.document.location?.reload();
          }
        }
        this.hasInitialConnectionBeenEstablished = true;
        return true;
      }),
      catchError((err) => {
        if (this.connectionStateSubject.value === ConnectionState.CONNECTED) {
          if (err.status !== 0) {
            this.logger.warn("Connection lost in monitor", err);
          } else {
            this.logger.debug("Connection lost in monitor (server offline)");
          }
          this.connectionStateSubject.next(ConnectionState.DISCONNECTED);
        }
        return of(false);
      }),
    );
  }

  private isVersionMismatchReloadNeeded(serverVersion: string): boolean {
    if (
      typeof window === "undefined" ||
      (window as any)?.isPlaywright ||
      isDevMode() ||
      !CLIENT_VERSION_BUILD ||
      CLIENT_VERSION_BUILD === "0.0.0_dev" ||
      !serverVersion ||
      serverVersion === "0.0.0_dev"
    ) {
      return false;
    }
    const cleanClient = CLIENT_VERSION_BUILD.replace(/^v/i, "").trim();
    const cleanServer = serverVersion.replace(/^v/i, "").trim();
    if (!cleanClient || !cleanServer || cleanClient === cleanServer) {
      this.clearVersionReloadAttempt();
      return false;
    }
    try {
      const attempted = window.sessionStorage?.getItem(
        this.VERSION_RELOAD_GUARD_KEY,
      );
      if (attempted === cleanServer) {
        return false;
      }
      window.sessionStorage?.setItem(
        this.VERSION_RELOAD_GUARD_KEY,
        cleanServer,
      );
    } catch {
      // Ignore storage errors
    }
    return true;
  }

  private clearVersionReloadAttempt(): void {
    try {
      window.sessionStorage?.removeItem(this.VERSION_RELOAD_GUARD_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  /**
   * Explicitly set state, useful for initial checks or handling fatal errors.
   */
  setConnectionState(state: ConnectionState) {
    this.connectionStateSubject.next(state);
  }

  /**
   * Helper to wait for connection to be established.
   */
  async waitForConnection(): Promise<void> {
    const isConnected = await this.checkConnection().toPromise();
    if (isConnected) return;

    // If not connected, poll rapidly until connected
    return new Promise((resolve) => {
      const sub = interval(1000)
        .pipe(switchMap(() => this.checkConnection()))
        .subscribe((connected) => {
          if (connected) {
            sub.unsubscribe();
            resolve();
          }
        });
    });
  }
}
