package com.antigravity.importer;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * Turns a Scale cell of a car import into a value the Slotcar Editor knows (#1210): "1/24", "1/32",
 * "1/43", "1/64" or "other". People write a scale the way the editor shows it ("1/64 (HO)", "1:64
 * (HO)", "Andere"), or as "1:32", "HO", "1/32 scale" or "32".
 */
final class CarScale {

  static final String OTHER = "other";

  private static final String[] SCALES = {"1/24", "1/32", "1/43", "1/64"};

  /** "Other" as the editor shows it, in its 7 languages. */
  private static final Set<String> OTHER_WORDS =
      new HashSet<>(
          Arrays.asList(
              "other", "andere", "otra", "otro", "autre", "altra", "altro", "anders", "outra",
              "outro"));

  private CarScale() {}

  /**
   * The scale for a cell: "" for an empty cell, one of the editor's values, or {@code null} when
   * the cell isn't a scale the editor has.
   */
  static String normalize(String value) {
    if (value == null) return "";
    String s = value.trim().toLowerCase(Locale.ROOT);
    if (s.isEmpty()) return "";
    if (OTHER_WORDS.contains(s)) return OTHER;

    s = s.replace("(ho)", " ho ").replace(':', '/').replace('\\', '/');
    s = s.replace("scale", " ").replace("schaal", " ").replace("maßstab", " ");
    s = s.replace("échelle", " ").replace("escala", " ").replace("scala", " ");
    s = s.replaceAll("\\s+", " ").trim();
    boolean ho = s.equals("ho") || s.endsWith(" ho") || s.startsWith("ho ");
    s = s.replace("ho", " ").replaceAll("\\s+", "").trim();
    if (s.isEmpty()) return ho ? "1/64" : null;

    for (String scale : SCALES) {
      String denominator = scale.substring(2);
      if (s.equals(scale) || s.equals(denominator)) {
        return scale;
      }
    }
    // A spreadsheet can turn "1/32" into the number 0.03125.
    try {
      double number = Double.parseDouble(s.replace(',', '.'));
      for (String scale : SCALES) {
        double fraction = 1.0 / Integer.parseInt(scale.substring(2));
        if (Math.abs(number - fraction) < 0.0005) return scale;
      }
    } catch (NumberFormatException e) {
      // Not a number: not a scale the editor has.
    }
    return null;
  }
}
