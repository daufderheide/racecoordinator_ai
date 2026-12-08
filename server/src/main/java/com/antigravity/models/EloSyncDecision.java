package com.antigravity.models;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.Locale;

/**
 * A user's answer to "Same person?" for two drivers of a club (#1328), by their global ids. One row
 * per pair; the newest answer wins, so undoing a link is just a newer {@link #DIFFERENT} answer.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
@JsonInclude(JsonInclude.Include.NON_NULL)
public class EloSyncDecision {

  public static final String SAME = "same";
  public static final String DIFFERENT = "different";

  @JsonProperty("a")
  private final String a;

  @JsonProperty("b")
  private final String b;

  @JsonProperty("verdict")
  private final String verdict;

  @JsonProperty("at")
  private final long at;

  @JsonProperty("installation_id")
  @JsonAlias("installationId")
  private final String installationId;

  /** The two ids are stored in a fixed order, so (a, b) and (b, a) are the same pair. */
  @JsonCreator
  public EloSyncDecision(
      @JsonProperty("a") String a,
      @JsonProperty("b") String b,
      @JsonProperty("verdict") String verdict,
      @JsonProperty("at") long at,
      @JsonProperty("installation_id") @JsonAlias("installationId") String installationId) {
    String x = normalize(a);
    String y = normalize(b);
    boolean swap = x.compareTo(y) > 0;
    this.a = swap ? y : x;
    this.b = swap ? x : y;
    this.verdict = SAME.equalsIgnoreCase(safe(verdict)) ? SAME : DIFFERENT;
    this.at = at;
    this.installationId = installationId;
  }

  /** The key of the pair two ids make, in either order. */
  public static String pairKey(String uidA, String uidB) {
    String x = normalize(uidA);
    String y = normalize(uidB);
    return x.compareTo(y) <= 0 ? x + "|" + y : y + "|" + x;
  }

  @JsonIgnore
  public String getEntityId() {
    return a + "|" + b;
  }

  public String getA() {
    return a;
  }

  public String getB() {
    return b;
  }

  public String getVerdict() {
    return verdict;
  }

  @JsonIgnore
  public boolean isSame() {
    return SAME.equals(verdict);
  }

  public long getAt() {
    return at;
  }

  public String getInstallationId() {
    return installationId;
  }

  /** True when this answer should replace {@code other} for the same pair. */
  public boolean isNewerThan(EloSyncDecision other) {
    return other == null || at > other.at;
  }

  private static String normalize(String uid) {
    return safe(uid).toLowerCase(Locale.ROOT);
  }

  private static String safe(String s) {
    return s == null ? "" : s.trim();
  }
}
