package com.antigravity.service;

import com.antigravity.service.AssetDefaultsInitializer.DefaultAsset;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Built-in race images a race can pick instead of the standard ones: moving flags and start light
 * sets. The moving flags are animated WebP files, which keep the soft edges that a GIF would lose.
 */
final class RaceImageDefaults {

  /** File and id key, and the name shown in the asset list. */
  private static final String[][] MOVING_FLAG_STYLES = {
    {"waving", "Waving"},
    {"neon_moving", "Neon, waving"},
    {"crossed_moving", "Crossed, waving"},
    {"panel_moving", "Panel, moving"}
  };

  private static final String[][] FLAG_COLOURS = {
    {"green", "Green"},
    {"yellow", "Yellow"},
    {"red", "Red"},
    {"white", "White"},
    {"checkered", "Checkered"},
    {"black", "Black"},
    {"green_yellow", "Yellow Green"}
  };

  private static final String[][] START_LIGHT_STYLES = {
    {"neon", "Neon"}, {"panel", "Panel"}, {"dial", "Dial"}
  };

  private static final String[][] START_LIGHT_STATES = {
    {"red_on", "Red"}, {"red_dim", "Dim"}, {"green", "Green"}
  };

  static final List<DefaultAsset> ASSETS = createAssets();

  private RaceImageDefaults() {}

  private static List<DefaultAsset> createAssets() {
    List<DefaultAsset> assets = new ArrayList<>();
    for (String[] style : MOVING_FLAG_STYLES) {
      for (String[] colour : FLAG_COLOURS) {
        String key = "flag_" + style[0] + "_" + colour[0];
        String name = colour[1] + " Flag (" + style[1] + ")";
        assets.add(new DefaultAsset("default_" + key, key + ".webp", name));
      }
    }
    for (String[] style : START_LIGHT_STYLES) {
      for (String[] state : START_LIGHT_STATES) {
        String key = "start_" + style[0] + "_" + state[0];
        String name = "Start Lamp " + state[1] + " (" + style[1] + ")";
        assets.add(new DefaultAsset("default_" + key, key + ".png", name));
      }
    }
    return Collections.unmodifiableList(assets);
  }
}
