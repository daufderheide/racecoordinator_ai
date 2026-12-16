package com.antigravity.service;

import com.antigravity.models.AssistantDtos.AssistantAskRequest;
import com.antigravity.models.AssistantDtos.AssistantAskResponse;
import com.antigravity.models.AssistantDtos.ProposedChange;
import com.antigravity.models.AssistantDtos.UiTargetSpec;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Maps assistant questions, answers, and schema changes to concrete UI element IDs. */
public final class AssistantUiTargetMatcher {

  private static final Pattern WORD_PATTERN = Pattern.compile("[a-z0-9]+");
  private static final Set<String> STOP_WORDS =
      new HashSet<>(
          Arrays.asList(
              "a", "an", "and", "are", "can", "do", "does", "for", "how", "i", "in", "is", "it",
              "me", "my", "of", "on", "or", "set", "the", "to", "use", "what", "when", "where",
              "which", "why", "with", "work"));

  private AssistantUiTargetMatcher() {}

  public static List<Map<String, Object>> toPromptUiTargets(List<UiTargetSpec> uiTargets) {
    List<Map<String, Object>> list = new ArrayList<>();
    if (uiTargets == null) {
      return list;
    }
    int limit = Math.min(uiTargets.size(), 60);
    for (int i = 0; i < limit; i++) {
      UiTargetSpec t = uiTargets.get(i);
      if (t == null || t.id == null || t.id.trim().isEmpty()) {
        continue;
      }
      Map<String, Object> m = new HashMap<>();
      m.put("id", t.id);
      if (t.sectionId != null && !t.sectionId.isEmpty()) {
        m.put("sectionId", t.sectionId);
      }
      if (t.label != null && !t.label.isEmpty()) {
        m.put("label", t.label);
      }
      if (t.path != null && !t.path.isEmpty()) {
        m.put("path", t.path);
      }
      list.add(m);
    }
    return list;
  }

  public static List<String> resolveHelpStepIds(
      AssistantAskRequest req, AssistantAskResponse resp) {
    if (req == null || resp == null) {
      return new ArrayList<>();
    }
    List<UiTargetSpec> targets = req.uiTargets != null ? req.uiTargets : CollectionsHelper.empty();
    if (targets.isEmpty()) {
      return resp.helpStepIds != null ? resp.helpStepIds : new ArrayList<>();
    }

    Set<String> validIds = new HashSet<>();
    Map<String, String> pathToId = new HashMap<>();
    Map<String, UiTargetSpec> targetById = new HashMap<>();
    for (UiTargetSpec t : targets) {
      if (t != null && t.id != null && !t.id.trim().isEmpty()) {
        String id = stripHash(t.id);
        validIds.add(id);
        targetById.put(id, t);
        if (t.path != null && !t.path.trim().isEmpty()) {
          pathToId.putIfAbsent(t.path.trim(), id);
        }
      }
    }

    LinkedHashSet<String> resolved = new LinkedHashSet<>();
    if (resp.helpStepIds != null) {
      for (String raw : resp.helpStepIds) {
        String clean = stripHash(raw);
        if (validIds.contains(clean)) {
          resolved.add(clean);
          if (resolved.size() >= 3) {
            break;
          }
        }
      }
    }
    if (!resolved.isEmpty()) {
      return collapseRedundantSectionChildren(new ArrayList<>(resolved), targetById, req.question);
    }

    if (resp.proposedChanges != null) {
      for (ProposedChange change : resp.proposedChanges) {
        if (change != null && change.path != null) {
          String targetId = pathToId.get(change.path.trim());
          if (targetId != null) {
            resolved.add(targetId);
            if (resolved.size() >= 3) {
              return new ArrayList<>(resolved);
            }
          }
        }
      }
    }
    if (!resolved.isEmpty()) {
      return new ArrayList<>(resolved);
    }

    return matchByText(targets, req.question, resp.answer);
  }

  private static List<String> collapseRedundantSectionChildren(
      List<String> ids, Map<String, UiTargetSpec> targetById, String question) {
    if (ids.size() <= 1) {
      return ids;
    }
    Set<String> selectedSections = new HashSet<>();
    for (String id : ids) {
      UiTargetSpec t = targetById.get(id);
      if (t != null && isSectionTarget(t)) {
        selectedSections.add(stripHash(t.id));
      }
    }
    if (selectedSections.isEmpty()) {
      return ids;
    }
    String qNorm = normalizePhrase(question);
    Set<String> qTokens = tokenize(qNorm);
    List<String> filtered = new ArrayList<>();
    for (String id : ids) {
      UiTargetSpec t = targetById.get(id);
      if (t != null
          && !isSectionTarget(t)
          && t.sectionId != null
          && selectedSections.contains(stripHash(t.sectionId))) {
        double qScore = scoreTarget(t, qNorm, "", qTokens, CollectionsHelper.emptySet()).qScore;
        if (qScore < 12.0) {
          continue;
        }
      }
      filtered.add(id);
    }
    return filtered.isEmpty() ? ids : filtered;
  }

  private static List<String> matchByText(
      List<UiTargetSpec> targets, String question, String answer) {
    String qNorm = normalizePhrase(question);
    String aNorm = normalizePhrase(answer);
    Set<String> qTokens = tokenize(qNorm);
    Set<String> aTokens = tokenize(aNorm);

    List<ScoredTarget> scored = new ArrayList<>();
    double bestScore = 0;
    double bestQScore = 0;
    for (UiTargetSpec t : targets) {
      if (t == null || t.id == null || t.id.trim().isEmpty()) {
        continue;
      }
      ScoredTarget st = scoreTarget(t, qNorm, aNorm, qTokens, aTokens);
      if (st.score >= 6.0) {
        scored.add(st);
        if (st.score > bestScore) {
          bestScore = st.score;
        }
        if (st.qScore > bestQScore) {
          bestQScore = st.qScore;
        }
      }
    }

    if (scored.isEmpty()) {
      return new ArrayList<>();
    }
    scored.sort((x, y) -> Double.compare(y.score, x.score));
    double minScore = Math.max(6.0, bestScore * 0.65);
    double minQScore = bestQScore >= 15.0 ? bestQScore * 0.5 : 0.0;
    LinkedHashSet<String> result = new LinkedHashSet<>();
    for (ScoredTarget st : scored) {
      if (st.score >= minScore && st.qScore >= minQScore) {
        result.add(st.id);
        if (result.size() >= 3) {
          break;
        }
      }
    }
    return new ArrayList<>(result);
  }

  private static ScoredTarget scoreTarget(
      UiTargetSpec t, String qNorm, String aNorm, Set<String> qTokens, Set<String> aTokens) {
    String labelNorm = normalizePhrase(t.label);
    Set<String> labelTokens = tokenize(labelNorm);
    Set<String> extraTokens =
        tokenize(
            normalizePhrase(
                (t.keywords != null ? t.keywords : "") + " " + (t.path != null ? t.path : "")));

    double qScore = 0.0;
    double aScore = 0.0;
    boolean hasQuestionMatch = qTokens.isEmpty();
    if (!labelNorm.isEmpty()) {
      if (!qNorm.isEmpty() && qNorm.contains(labelNorm)) {
        qScore += 20.0 + labelTokens.size() * 2.0;
        hasQuestionMatch = true;
      } else if (!aNorm.isEmpty() && aNorm.contains(labelNorm) && labelTokens.size() >= 2) {
        aScore += 8.0 + labelTokens.size();
      }
    }
    for (String tok : labelTokens) {
      if (qTokens.contains(tok)) {
        qScore += 5.0;
        hasQuestionMatch = true;
      } else if (aTokens.contains(tok)) {
        aScore += 2.0;
      }
    }
    for (String tok : extraTokens) {
      if (!labelTokens.contains(tok)) {
        if (qTokens.contains(tok)) {
          qScore += 3.5;
          hasQuestionMatch = true;
        } else if (aTokens.contains(tok)) {
          aScore += 1.0;
        }
      }
    }
    double score = hasQuestionMatch ? qScore + aScore : 0.0;
    if (isSectionTarget(t) && score > 0) {
      // Tie-break in favor of specific fields over whole-section targets without disqualifying
      // sections.
      score -= 0.5;
    }
    return new ScoredTarget(stripHash(t.id), score, hasQuestionMatch ? qScore : 0.0);
  }

  private static boolean isSectionTarget(UiTargetSpec t) {
    return t.sectionId != null && stripHash(t.id).equals(stripHash(t.sectionId));
  }

  private static String normalizePhrase(String text) {
    if (text == null) {
      return "";
    }
    Matcher m = WORD_PATTERN.matcher(text.toLowerCase(Locale.ROOT));
    StringBuilder sb = new StringBuilder();
    while (m.find()) {
      if (sb.length() > 0) {
        sb.append(' ');
      }
      sb.append(stemToken(m.group()));
    }
    return sb.toString();
  }

  private static String stemToken(String token) {
    if (token.length() > 3 && token.endsWith("s") && !token.endsWith("ss")) {
      return token.substring(0, token.length() - 1);
    }
    return token;
  }

  private static Set<String> tokenize(String normalized) {
    Set<String> tokens = new HashSet<>();
    if (normalized == null || normalized.isEmpty()) {
      return tokens;
    }
    for (String part : normalized.split(" ")) {
      if (part.length() > 1 && !STOP_WORDS.contains(part)) {
        tokens.add(part);
      }
    }
    return tokens;
  }

  private static String stripHash(String id) {
    if (id == null) {
      return "";
    }
    String trimmed = id.trim();
    return trimmed.startsWith("#") ? trimmed.substring(1) : trimmed;
  }

  private static final class ScoredTarget {
    final String id;
    final double score;
    final double qScore;

    ScoredTarget(String id, double score, double qScore) {
      this.id = id;
      this.score = score;
      this.qScore = qScore;
    }
  }

  private static final class CollectionsHelper {
    static <T> List<T> empty() {
      return new ArrayList<>();
    }

    static <T> Set<T> emptySet() {
      return new HashSet<>();
    }
  }
}
