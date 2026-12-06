package com.antigravity.importer;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class CarScaleTest {

  private static void is(String expected, String... cells) {
    for (String cell : cells) {
      assertEquals(cell, expected, CarScale.normalize(cell));
    }
  }

  @Test
  public void editorValuesStayTheSame() {
    is("1/24", "1/24");
    is("1/32", "1/32");
    is("1/43", "1/43");
    is("1/64", "1/64");
    is("other", "other");
  }

  @Test
  public void editorLabelsInEveryLanguage() {
    is("1/64", "1/64 (HO)", "1:64 (HO)", " 1/64 (ho) ");
    is("other", "Other", "OTHER", "Andere", "Otra", "Autre", "Altra", "Anders", "Outra");
  }

  @Test
  public void commonWaysOfWritingAScale() {
    is("1/32", "1:32", "1 / 32", "1/32 scale", "Scale 1:32", "32", "1\\32", "schaal 1:32");
    is("1/24", "1:24", "24");
    is("1/43", "1:43", "43");
    is("1/64", "HO", "ho", "HO 1/64", "1:64", "64");
  }

  @Test
  public void numbersFromASpreadsheet() {
    is("1/32", "0.03125", "0,03125");
    is("1/24", "0.0416666667");
    is("1/64", "0.015625");
  }

  @Test
  public void emptyIsEmpty() {
    is("", "", "   ", null);
  }

  @Test
  public void unknownScalesAreNull() {
    for (String cell : new String[] {"1/87", "1:87 HO", "N", "big", "0.5", "1/10"}) {
      assertNull(cell, CarScale.normalize(cell));
    }
  }
}
