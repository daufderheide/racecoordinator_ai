package com.antigravity.models;

import com.antigravity.race.ServerToClientObject;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public class Model extends ServerToClientObject {

  @JsonProperty("_id")
  private final String id;

  @JsonProperty("entity_id")
  private final String entityId;

  /**
   * The global id (#1328), the same on every PC. Only the server sets it, when a row is saved
   * (GlobalIds); it's left out of the JSON when unknown, so saving a model that doesn't carry it
   * keeps the stored one.
   */
  @JsonProperty("uid")
  @JsonInclude(JsonInclude.Include.NON_NULL)
  private String uid;

  public Model(@JsonProperty("_id") String id, @JsonProperty("entity_id") String entityId) {
    super(entityId);
    this.id = id != null ? id : getObjectId();
    this.entityId = (entityId != null) ? entityId : this.id;
  }

  public String getId() {
    return id;
  }

  public String getEntityId() {
    return entityId;
  }

  public String getUid() {
    return uid;
  }

  /** For Builders that copy a model: keeps its global id on the copy. */
  void assignUid(String uid) {
    this.uid = uid;
  }
}
