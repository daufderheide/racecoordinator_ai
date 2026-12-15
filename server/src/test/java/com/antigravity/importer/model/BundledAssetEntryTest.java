package com.antigravity.importer.model;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.importer.model.BundledAssetEntry.AudioSetItem;
import com.antigravity.importer.model.BundledAssetEntry.ImageSetItem;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Collections;
import org.junit.Test;

public class BundledAssetEntryTest {

  @Test
  public void testDefaultConstructorsAndNullDefensiveCopies() {
    BundledAssetEntry empty = new BundledAssetEntry();
    assertNull(empty.getOriginalId());
    assertNull(empty.getName());
    assertNull(empty.getType());
    assertFalse(empty.isDefault());
    assertNull(empty.getZipEntry());
    assertNull(empty.getHash());
    assertNotNull(empty.getImages());
    assertTrue(empty.getImages().isEmpty());
    assertNotNull(empty.getAudioEntries());
    assertTrue(empty.getAudioEntries().isEmpty());

    ImageSetItem emptyImg = new ImageSetItem();
    assertNull(emptyImg.getName());
    assertEquals(0, emptyImg.getPercentage());
    assertNull(emptyImg.getZipEntry());
    assertNull(emptyImg.getHash());

    AudioSetItem emptyAudio = new AudioSetItem();
    assertNull(emptyAudio.getName());
    assertEquals(0f, emptyAudio.getTimeSeconds(), 0.001f);
    assertNull(emptyAudio.getType());
    assertNull(emptyAudio.getText());
    assertEquals(0, emptyAudio.getPercentage());
    assertNull(emptyAudio.getTriggerMode());
    assertNull(emptyAudio.getZipEntry());
    assertNull(emptyAudio.getHash());

    BundledAssetEntry withNullLists =
        new BundledAssetEntry("id1", "Flag", "image", true, "media/flag.png", "abc", null, null);
    assertEquals("id1", withNullLists.getOriginalId());
    assertEquals("Flag", withNullLists.getName());
    assertEquals("image", withNullLists.getType());
    assertTrue(withNullLists.isDefault());
    assertEquals("media/flag.png", withNullLists.getZipEntry());
    assertEquals("abc", withNullLists.getHash());
    assertTrue(withNullLists.getImages().isEmpty());
    assertTrue(withNullLists.getAudioEntries().isEmpty());
  }

  @Test
  public void testJsonRoundTripForImageSetAndAudioSet() throws Exception {
    ImageSetItem imgItem = new ImageSetItem("full.png", 100, "media/full.png", "h1");
    AudioSetItem audioItem =
        new AudioSetItem(
            "10s.wav", 10.5f, "preset", "Ten seconds", 25, "remaining", "media/10.wav", "h2");

    BundledAssetEntry entry =
        new BundledAssetEntry(
            "set-1",
            "Countdown Set",
            "audio_set",
            false,
            null,
            null,
            Collections.singletonList(imgItem),
            Collections.singletonList(audioItem));

    ObjectMapper mapper = new ObjectMapper();
    String json = mapper.writeValueAsString(entry);
    BundledAssetEntry deserialized = mapper.readValue(json, BundledAssetEntry.class);

    assertEquals("set-1", deserialized.getOriginalId());
    assertEquals("Countdown Set", deserialized.getName());
    assertEquals("audio_set", deserialized.getType());
    assertFalse(deserialized.isDefault());
    assertEquals(1, deserialized.getImages().size());
    assertEquals("full.png", deserialized.getImages().get(0).getName());
    assertEquals(100, deserialized.getImages().get(0).getPercentage());
    assertEquals("media/full.png", deserialized.getImages().get(0).getZipEntry());
    assertEquals("h1", deserialized.getImages().get(0).getHash());

    assertEquals(1, deserialized.getAudioEntries().size());
    AudioSetItem roundAudio = deserialized.getAudioEntries().get(0);
    assertEquals("10s.wav", roundAudio.getName());
    assertEquals(10.5f, roundAudio.getTimeSeconds(), 0.001f);
    assertEquals("preset", roundAudio.getType());
    assertEquals("Ten seconds", roundAudio.getText());
    assertEquals(25, roundAudio.getPercentage());
    assertEquals("remaining", roundAudio.getTriggerMode());
    assertEquals("media/10.wav", roundAudio.getZipEntry());
    assertEquals("h2", roundAudio.getHash());
  }
}
