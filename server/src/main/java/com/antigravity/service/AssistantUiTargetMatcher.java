package com.antigravity.service;

import com.antigravity.models.AssistantDtos.AssistantAskRequest;
import com.antigravity.models.AssistantDtos.AssistantAskResponse;
import com.antigravity.models.AssistantDtos.ProposedChange;
import com.antigravity.models.AssistantDtos.UiTargetSpec;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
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

  private static final Pattern WORD_PATTERN = Pattern.compile("[\\p{L}\\p{N}]+");
  private static final Pattern CROSS_PAGE_TRACK_CONFIG_PATTERN =
      Pattern.compile(
          "\\b(?:configure|config|set\\s*up|setup|edit|calibrate|wire|wiring|build|change)\\s+(?:my|the|a|your)?\\s*(?:slot\\s+)?tracks?\\b");
  private static final Pattern TRACK_HARDWARE_PATTERN =
      Pattern.compile("\\b(?:arduino|phidget|debounce|voltage divider|lap sensor|track editor)\\b");
  private static final Pattern TRACK_SELECTION_PATTERN =
      Pattern.compile("\\b(?:select|choose|pick|switch)\\s+(?:my|the|a)?\\s*tracks?\\b");
  private static final Pattern EDIT_BLOCKED_PATTERN =
      Pattern.compile(
          "\\b(?:can't|cannot|can\\s+not|unable\\s+to|won't|not\\s+able\\s+to)\\b[^.?!]*\\bedit\\b");
  private static final Pattern ASSISTANT_CONFIG_PATTERN =
      Pattern.compile(
          "(?:\\b(?:ollama|gemini|groq|api[\\s-]*key|apikey|provider\\s*mode|daily\\s*(?:quota|limit)|assistant\\s*settings|refresh\\s*kb|knowledge\\s*base|community\\s*(?:relay|hub)|workers\\s*ai|dev\\s*bypass)\\b"
              + "|(?:assistant|assistent|asistente|assistente).{0,24}(?:einstellung|konfigur|configur|param[eè]tr|impostazion|instelling|kontingent|cuota|limite)"
              + "|(?:ollama|gemini|groq))",
          Pattern.UNICODE_CASE);
  private static final Pattern OVERVIEW_INTENT_PATTERN =
      Pattern.compile(
          "(?:\\b(?:how\\s+(?:does|do)\\b[^.?!]*\\bwork\\b"
              + "|how\\s+do\\s+(?:i|you)\\s+use\\b"
              + "|what\\s+(?:is|does)\\b"
              + "|what\\s+can\\s+(?:i|you)\\s+do\\b"
              + "|(?:give|show|walk)\\s+me\\b[^.?!]*\\b(?:tour|overview|walkthrough|around)\\b"
              + "|show\\s+me\\s+around\\b"
              + "|guided\\s+(?:tour|flow)\\b)\\b"
              + "|wie\\s+funktioniert|wofür\\s+ist|überblick"
              + "|c[oó]mo\\s+funciona|qu[eé]\\s+hace|vista\\s+general"
              + "|comment\\s+fonctionne|[aà]\\s+quoi\\s+sert|visite\\s+guid[eé]e"
              + "|come\\s+funziona|panoramica"
              + "|hoe\\s+werkt|wat\\s+doet|overzicht"
              + "|como\\s+funciona|vis[aã]o\\s+geral)",
          Pattern.UNICODE_CASE);
  private static final Pattern GENERIC_PAGE_REF_PATTERN =
      Pattern.compile(
          "(?:\\b(?:this\\s+(?:page|editor|screen|view|tab|manager|explorer|tool)|here)\\b"
              + "|\\b(?:guided\\s+(?:tour|flow)|walkthrough|show\\s+me\\s+around)\\b"
              + "|diese(?:r|s)?\\s+(?:seite|editor|ansicht|bereich)"
              + "|est[ae]\\s+(?:p[aá]gina|editor|pantalla|vista)"
              + "|cette\\s+page|cet\\s+[eé]diteur|cet\\s+[eé]cran"
              + "|quest[ao]\\s+(?:pagina|editor|schermata)"
              + "|deze\\s+pagina|deze\\s+editor|dit\\s+scherm"
              + "|est[ae]\\s+(?:p[aá]gina|editor|tela))",
          Pattern.UNICODE_CASE);
  private static final Set<String> CORE_LABEL_STRIP_PREFIXES =
      new HashSet<>(Arrays.asList("new", "add", "create", "manage", "select", "open"));
  private static final Set<String> STOP_WORDS =
      new HashSet<>(
          Arrays.asList(
              "a", "an", "and", "are", "can", "do", "does", "for", "how", "i", "in", "is", "it",
              "me", "my", "of", "on", "or", "the", "to", "use", "what", "when", "where", "which",
              "why", "with", "work"));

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
    boolean editUnlockIntent = isEditUnlockIntent(req.question, resp.answer);
    boolean bugReportIntent = isBugReportIntent(req.question);
    boolean hasProposedChanges = resp.proposedChanges != null && !resp.proposedChanges.isEmpty();
    if (!hasProposedChanges && isCrossPageTrackQuestion(req.page, req.question)) {
      return new ArrayList<>();
    }
    if (!hasProposedChanges && isAssistantConfigQuestion(req.question)) {
      boolean hasSettingsBtn =
          targets.stream()
              .anyMatch(t -> t != null && "assistant-settings-btn".equals(stripHash(t.id)));
      if (hasSettingsBtn) {
        return Collections.singletonList("assistant-settings-btn");
      }
      return new ArrayList<>();
    }
    if (targets.isEmpty()) {
      return resolveDirectHelpStepIds(resp, editUnlockIntent, bugReportIntent);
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
        if ("edit-track-btn".equals(clean) && !editUnlockIntent) {
          continue;
        }
        if ("report-bug-btn".equals(clean) && !bugReportIntent) {
          continue;
        }
        if (validIds.contains(clean)) {
          resolved.add(clean);
          if (resolved.size() >= 3) {
            break;
          }
        }
      }
    }
    if (!resolved.isEmpty()) {
      List<String> collapsed =
          collapseRedundantSectionChildren(new ArrayList<>(resolved), targetById, req.question);
      List<String> textMatched =
          matchByText(targets, req.question, resp.answer, editUnlockIntent, bugReportIntent);
      if (shouldOverrideWithTextMatched(collapsed, textMatched, targetById, req, resp)) {
        return collapseRedundantSectionChildren(textMatched, targetById, req.question);
      }
      return collapsed;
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

    List<String> textMatched =
        matchByText(targets, req.question, resp.answer, editUnlockIntent, bugReportIntent);
    return collapseRedundantSectionChildren(textMatched, targetById, req.question);
  }

  static boolean isCrossPageTrackQuestion(String currentPage, String question) {
    if ("track-editor".equals(currentPage) || question == null) {
      return false;
    }
    String qLower = question.toLowerCase(Locale.ROOT);
    if (TRACK_SELECTION_PATTERN.matcher(qLower).find()) {
      return false;
    }
    return CROSS_PAGE_TRACK_CONFIG_PATTERN.matcher(qLower).find()
        || TRACK_HARDWARE_PATTERN.matcher(qLower).find();
  }

  static boolean isAssistantConfigQuestion(String question) {
    if (question == null || question.trim().isEmpty()) {
      return false;
    }
    return ASSISTANT_CONFIG_PATTERN.matcher(question.toLowerCase(Locale.ROOT)).find();
  }

  static boolean isPageOverviewQuestion(String currentPage, String question) {
    if (question == null || question.trim().isEmpty()) {
      return false;
    }
    String qLower = question.toLowerCase(Locale.ROOT).trim();
    if (!OVERVIEW_INTENT_PATTERN.matcher(qLower).find()) {
      return false;
    }
    if (GENERIC_PAGE_REF_PATTERN.matcher(qLower).find()) {
      return true;
    }
    if (currentPage == null || currentPage.trim().isEmpty()) {
      return false;
    }
    for (String alias : pageAliases(currentPage.trim().toLowerCase(Locale.ROOT))) {
      if (qLower.contains(alias)) {
        return true;
      }
    }
    return false;
  }

  private static List<String> pageAliases(String slug) {
    List<String> aliases = new ArrayList<>();
    aliases.add(slug.replace('-', ' '));
    switch (slug) {
      case "car-editor":
        aliases.add("slotcar editor");
        aliases.add("slot car editor");
        break;
      case "raceday-setup":
        aliases.add("race day setup");
        break;
      case "custom-rotation-editor":
        aliases.add("rotation editor");
        break;
      case "modify-heats":
        aliases.add("modify heats");
        break;
      case "default-raceday":
      case "raceday":
        aliases.add("race day");
        aliases.add("raceday");
        break;
      default:
        break;
    }
    return aliases;
  }

  static boolean isBugReportIntent(String question) {
    if (question == null || question.trim().isEmpty()) {
      return false;
    }
    String qLower = question.toLowerCase(Locale.ROOT);
    return qLower.contains("bug")
        || qLower.contains("report")
        || qLower.contains("issue")
        || qLower.contains("problem")
        || qLower.contains("error")
        || qLower.contains("crash")
        || qLower.contains("broken")
        || qLower.contains("defect")
        || qLower.contains("glitch")
        || qLower.contains("feedback")
        || qLower.contains("fehler")
        || qLower.contains("melde")
        || qLower.contains("informar")
        || qLower.contains("signaler")
        || qLower.contains("problème")
        || qLower.contains("segnal")
        || qLower.contains("errore")
        || qLower.contains("fout")
        || qLower.contains("melden")
        || qLower.contains("erro")
        || qLower.contains("relatar");
  }

  static boolean isEditUnlockIntent(String question, String answer) {
    String combined =
        ((question != null ? question : "") + " " + (answer != null ? answer : ""))
            .toLowerCase(Locale.ROOT);
    return combined.contains("read-only")
        || combined.contains("read only")
        || combined.contains("readonly")
        || combined.contains("locked")
        || combined.contains("unlock")
        || combined.contains("pencil")
        || EDIT_BLOCKED_PATTERN.matcher(combined).find()
        || combined.contains("edit button")
        || combined.contains("edit icon")
        || combined.contains("edit mode")
        || combined.contains("toggle edit")
        || combined.contains("schreibgeschützt")
        || combined.contains("gesperrt")
        || combined.contains("entsperren")
        || combined.contains("solo lectura")
        || combined.contains("bloquead")
        || combined.contains("desbloqu")
        || combined.contains("lecture seule")
        || combined.contains("verrouill")
        || combined.contains("déverrouill")
        || combined.contains("sola lettura")
        || combined.contains("bloccat")
        || combined.contains("alleen-lezen")
        || combined.contains("vergrendeld")
        || combined.contains("ontgrendel")
        || combined.contains("somente leitura");
  }

  private static List<String> collapseRedundantSectionChildren(
      List<String> ids, Map<String, UiTargetSpec> targetById, String question) {
    if (ids.size() <= 1) {
      return ids;
    }
    Set<String> containerIds = collectContainerIds(targetById);
    Set<String> selectedContainers = new HashSet<>();
    for (String id : ids) {
      if (containerIds.contains(id)) {
        selectedContainers.add(id);
      }
    }
    if (selectedContainers.isEmpty()) {
      return ids;
    }
    String qNorm = normalizePhrase(question);
    Set<String> qTokens = tokenize(qNorm);
    Set<String> strongChildAncestors = new HashSet<>();
    for (String id : ids) {
      UiTargetSpec t = targetById.get(id);
      if (t != null && !containerIds.contains(id) && t.sectionId != null) {
        double qScore = scoreTarget(t, qNorm, "", qTokens, CollectionsHelper.emptySet()).qScore;
        if (qScore >= 12.0) {
          addAncestorContainers(t, targetById, strongChildAncestors);
        }
      } else if (t != null && isSubContainerTarget(t)) {
        double qScore = scoreTarget(t, qNorm, "", qTokens, CollectionsHelper.emptySet()).qScore;
        if (qScore >= 12.0) {
          strongChildAncestors.add(stripHash(t.sectionId));
        }
      }
    }
    List<String> filtered = new ArrayList<>();
    for (String id : ids) {
      UiTargetSpec t = targetById.get(id);
      if (t != null && containerIds.contains(id) && strongChildAncestors.contains(id)) {
        continue;
      }
      if (t != null
          && !containerIds.contains(id)
          && t.sectionId != null
          && hasSelectedAncestor(t, targetById, selectedContainers)) {
        double qScore = scoreTarget(t, qNorm, "", qTokens, CollectionsHelper.emptySet()).qScore;
        if (qScore < 12.0) {
          continue;
        }
      }
      filtered.add(id);
    }
    return filtered.isEmpty() ? ids : filtered;
  }

  private static Set<String> collectContainerIds(Map<String, UiTargetSpec> targetById) {
    Set<String> containers = new HashSet<>();
    for (UiTargetSpec t : targetById.values()) {
      if (t == null) {
        continue;
      }
      if (isSectionTarget(t)) {
        containers.add(stripHash(t.id));
      } else if (t.sectionId != null && !t.sectionId.trim().isEmpty()) {
        String parent = stripHash(t.sectionId);
        if (targetById.containsKey(parent)) {
          containers.add(parent);
        }
      }
    }
    return containers;
  }

  private static boolean isSubContainerTarget(UiTargetSpec t) {
    return t.sectionId != null
        && !t.sectionId.trim().isEmpty()
        && !stripHash(t.id).equals(stripHash(t.sectionId));
  }

  private static void addAncestorContainers(
      UiTargetSpec t, Map<String, UiTargetSpec> targetById, Set<String> out) {
    UiTargetSpec cursor = t;
    for (int depth = 0; depth < 4 && cursor != null && cursor.sectionId != null; depth++) {
      String parentId = stripHash(cursor.sectionId);
      if (parentId.isEmpty() || !out.add(parentId)) {
        break;
      }
      cursor = targetById.get(parentId);
    }
  }

  private static boolean hasSelectedAncestor(
      UiTargetSpec t, Map<String, UiTargetSpec> targetById, Set<String> selectedContainers) {
    UiTargetSpec cursor = t;
    for (int depth = 0; depth < 4 && cursor != null && cursor.sectionId != null; depth++) {
      String parentId = stripHash(cursor.sectionId);
      if (parentId.isEmpty()) {
        break;
      }
      if (selectedContainers.contains(parentId)) {
        return true;
      }
      cursor = targetById.get(parentId);
    }
    return false;
  }

  private static boolean allTargetsContainers(
      List<String> ids, Map<String, UiTargetSpec> targetById) {
    Set<String> containerIds = collectContainerIds(targetById);
    for (String id : ids) {
      if (!containerIds.contains(id)) {
        return false;
      }
    }
    return !ids.isEmpty();
  }

  private static boolean anyLeafDescendant(
      List<String> ids, Map<String, UiTargetSpec> targetById, Set<String> containerSet) {
    Set<String> allContainers = collectContainerIds(targetById);
    for (String id : ids) {
      if (allContainers.contains(id)) {
        continue;
      }
      UiTargetSpec t = targetById.get(id);
      if (t != null && hasSelectedAncestor(t, targetById, containerSet)) {
        return true;
      }
    }
    return false;
  }

  private static boolean anyLeafStrongInQuestion(
      List<String> ids, Map<String, UiTargetSpec> targetById, String question, double minScore) {
    Set<String> containerIds = collectContainerIds(targetById);
    String qNorm = normalizePhrase(question);
    Set<String> qTokens = tokenize(qNorm);
    for (String id : ids) {
      if (containerIds.contains(id)) {
        continue;
      }
      UiTargetSpec t = targetById.get(id);
      if (t == null) {
        continue;
      }
      double qScore = scoreTarget(t, qNorm, "", qTokens, CollectionsHelper.emptySet()).qScore;
      if (qScore >= minScore) {
        return true;
      }
    }
    return false;
  }

  private static boolean shouldOverrideWithTextMatched(
      List<String> collapsed,
      List<String> textMatched,
      Map<String, UiTargetSpec> targetById,
      AssistantAskRequest req,
      AssistantAskResponse resp) {
    if (textMatched.isEmpty() || collapsed.equals(textMatched)) {
      return false;
    }
    Set<String> collapsedSet = new HashSet<>(collapsed);
    boolean hasStrongMatchWithWeakPadding =
        (resp.proposedChanges == null || resp.proposedChanges.isEmpty())
            && collapsed.size() > 1
            && !textMatched.isEmpty()
            && anyTargetStrongInQuestion(textMatched, targetById, req.question, 20.0)
            && anyTargetWeakInQuestion(collapsed, targetById, req.question, 12.0);
    if (hasStrongMatchWithWeakPadding) {
      return true;
    }
    if ((allTargetsWeakInQuestionAndAnswer(collapsed, targetById, req.question, resp.answer)
            || allTargetsWeakInQuestion(collapsed, targetById, req.question, 12.0))
        && anyTargetStrongInQuestion(textMatched, targetById, req.question, 20.0)) {
      return true;
    }
    return allTargetsContainers(collapsed, targetById)
        && (anyLeafStrongInQuestion(textMatched, targetById, req.question, 20.0)
            || anyLeafDescendant(textMatched, targetById, collapsedSet));
  }

  private static boolean anyTargetWeakInQuestion(
      List<String> ids, Map<String, UiTargetSpec> targetById, String question, double minScore) {
    String qNorm = normalizePhrase(question);
    Set<String> qTokens = tokenize(qNorm);
    for (String id : ids) {
      UiTargetSpec t = targetById.get(id);
      if (t == null) {
        continue;
      }
      double qScore = scoreTarget(t, qNorm, "", qTokens, CollectionsHelper.emptySet()).qScore;
      if (qScore < minScore) {
        return true;
      }
    }
    return false;
  }

  private static boolean allTargetsWeakInQuestion(
      List<String> ids, Map<String, UiTargetSpec> targetById, String question, double minScore) {
    String qNorm = normalizePhrase(question);
    Set<String> qTokens = tokenize(qNorm);
    for (String id : ids) {
      UiTargetSpec t = targetById.get(id);
      if (t == null) {
        continue;
      }
      double qScore = scoreTarget(t, qNorm, "", qTokens, CollectionsHelper.emptySet()).qScore;
      if (qScore >= minScore) {
        return false;
      }
    }
    return true;
  }

  private static boolean allTargetsWeakInQuestionAndAnswer(
      List<String> ids, Map<String, UiTargetSpec> targetById, String question, String answer) {
    String qNorm = normalizePhrase(question);
    String aNorm = normalizePhrase(answer);
    Set<String> qTokens = tokenize(qNorm);
    Set<String> aTokens = tokenize(aNorm);
    for (String id : ids) {
      UiTargetSpec t = targetById.get(id);
      if (t == null) {
        continue;
      }
      ScoredTarget scored = scoreTarget(t, qNorm, aNorm, qTokens, aTokens);
      if (scored.qScore >= 12.0 || scored.score >= 15.0) {
        return false;
      }
    }
    return true;
  }

  private static boolean anyTargetStrongInQuestion(
      List<String> ids, Map<String, UiTargetSpec> targetById, String question, double minScore) {
    String qNorm = normalizePhrase(question);
    Set<String> qTokens = tokenize(qNorm);
    for (String id : ids) {
      UiTargetSpec t = targetById.get(id);
      if (t == null) {
        continue;
      }
      double qScore = scoreTarget(t, qNorm, "", qTokens, CollectionsHelper.emptySet()).qScore;
      if (qScore >= minScore) {
        return true;
      }
    }
    return false;
  }

  private static List<String> matchByText(
      List<UiTargetSpec> targets,
      String question,
      String answer,
      boolean allowEditTrackBtn,
      boolean allowReportBugBtn) {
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
      String tid = stripHash(t.id);
      if ("edit-track-btn".equals(tid) && !allowEditTrackBtn) {
        continue;
      }
      if ("report-bug-btn".equals(tid) && !allowReportBugBtn) {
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
      boolean fullLabelMatch =
          !qNorm.isEmpty()
              && ((labelTokens.size() >= 2
                      && (qNorm.contains(labelNorm) || qTokens.containsAll(labelTokens)))
                  || (labelTokens.size() == 1 && qTokens.size() <= 3 && qNorm.contains(labelNorm)));
      if (fullLabelMatch) {
        qScore += 20.0 + labelTokens.size() * 2.0;
        hasQuestionMatch = true;
      } else if (!qNorm.isEmpty() && isStrippedActionLabelMatch(labelNorm, qNorm, qTokens)) {
        qScore += 18.0 + labelTokens.size() * 2.0;
        hasQuestionMatch = true;
      } else if (!aNorm.isEmpty()
          && ((labelTokens.size() >= 2 && aNorm.contains(labelNorm))
              || (labelTokens.size() == 1 && aTokens.containsAll(labelTokens)))) {
        aScore += 8.0 + labelTokens.size() * 2.0;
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
    if (!qNorm.isEmpty() && hasKeywordPhraseMatch(t.keywords, qNorm, qTokens)) {
      qScore += 14.0;
      hasQuestionMatch = true;
    }
    double score = hasQuestionMatch ? qScore + aScore : 0.0;
    if (isSectionTarget(t) && score > 0) {
      // Tie-break in favor of specific fields over whole-section targets without disqualifying
      // sections.
      score -= 0.5;
    }
    return new ScoredTarget(stripHash(t.id), score, hasQuestionMatch ? qScore : 0.0);
  }

  private static boolean isStrippedActionLabelMatch(
      String labelNorm, String qNorm, Set<String> qTokens) {
    String[] parts = labelNorm.split(" ", 2);
    if (parts.length < 2 || !CORE_LABEL_STRIP_PREFIXES.contains(parts[0])) {
      return false;
    }
    String corePhrase = parts[1].trim();
    Set<String> coreTokens = tokenize(corePhrase);
    return coreTokens.size() >= 2
        && (qNorm.contains(corePhrase) || qTokens.containsAll(coreTokens));
  }

  private static boolean hasKeywordPhraseMatch(String keywords, String qNorm, Set<String> qTokens) {
    if (keywords == null || keywords.trim().isEmpty()) {
      return false;
    }
    for (String rawSegment : keywords.split("[,;|]+")) {
      String segNorm = normalizePhrase(rawSegment);
      if (segNorm.isEmpty()) {
        continue;
      }
      Set<String> segTokens = tokenize(segNorm);
      if (segTokens.size() >= 2 && (qNorm.contains(segNorm) || qTokens.containsAll(segTokens))) {
        return true;
      }
    }
    return false;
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

  private static List<String> resolveDirectHelpStepIds(
      AssistantAskResponse resp, boolean editUnlockIntent, boolean bugReportIntent) {
    List<String> direct = new ArrayList<>();
    if (resp.helpStepIds == null) {
      return direct;
    }
    for (String raw : resp.helpStepIds) {
      String clean = stripHash(raw);
      if (!clean.isEmpty()
          && (!"edit-track-btn".equals(clean) || editUnlockIntent)
          && (!"report-bug-btn".equals(clean) || bugReportIntent)) {
        direct.add(clean);
      }
    }
    return direct;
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
