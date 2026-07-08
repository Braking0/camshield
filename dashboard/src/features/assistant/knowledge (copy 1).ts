import type { Summary, CategoryCount, TrendPoint } from "../../lib/types";
import { titleCase } from "../../lib/format";

/**
 * Rule + retrieval assistant for fraud questions. It matches the user's intent
 * against a curated knowledge base and, where relevant, grounds the answer in
 * live analytics data. Fully explainable and self-contained — no external LLM —
 * which is the honest framing for a thesis (and it's cleanly extensible to one).
 */

export interface AssistantContext {
  summary?: Summary;
  categories?: CategoryCount[];
  trends?: TrendPoint[];
}

export interface Suggestion {
  label: string;
  prompt: string;
}

export const SUGGESTIONS: Suggestion[] = [
  { label: "Quelle est l'arnaque la plus fréquente ?", prompt: "Quelle est l'arnaque la plus fréquente ?" },
  { label: "La tendance de la fraude", prompt: "Quelle est la tendance de la fraude cette période ?" },
  { label: "Comment reconnaître un faux SMS MoMo ?", prompt: "Comment reconnaître un faux SMS MoMo ?" },
  { label: "Que faire si j'ai donné mon PIN ?", prompt: "Que faire si j'ai donné mon code PIN ?" },
  { label: "Résumé de la situation", prompt: "Donne-moi un résumé de la situation actuelle." },
];

interface Rule {
  keywords: string[];
  answer: (ctx: AssistantContext) => string;
}

const nf = new Intl.NumberFormat("fr");

const KB: Rule[] = [
  {
    keywords: ["fréquent", "frequent", "commune", "top", "plus courante", "principale"],
    answer: (c) => {
      const cats = c.categories ?? [];
      if (!cats.length) return "Je n'ai pas encore assez de données pour identifier l'arnaque la plus fréquente.";
      const top = cats[0];
      const total = cats.reduce((a, x) => a + x.count, 0);
      const share = Math.round((top.count / total) * 100);
      return `L'arnaque la plus signalée est « ${titleCase(top.category)} » — ${share}% des fraudes SMS détectées (${nf.format(top.count)} cas). Restez particulièrement vigilant face à ce type de message.`;
    },
  },
  {
    keywords: ["tendance", "trend", "évolu", "augment", "cette semaine", "cette période"],
    answer: (c) => {
      const s = c.trends ?? [];
      if (s.length < 4) return "Je n'ai pas encore assez d'historique pour dégager une tendance fiable.";
      const half = Math.floor(s.length / 2);
      const prev = s.slice(0, half).reduce((a, p) => a + p.threats, 0);
      const rec = s.slice(half).reduce((a, p) => a + p.threats, 0);
      if (prev === 0) return "Les détections sont trop récentes pour comparer les périodes.";
      const change = Math.round(((rec - prev) / prev) * 100);
      if (change > 5) return `Les menaces sont en hausse d'environ ${change}% sur la période. La vigilance doit être renforcée.`;
      if (change < -5) return `Bonne nouvelle : les menaces sont en baisse d'environ ${Math.abs(change)}% sur la période.`;
      return "Le niveau de menace est globalement stable sur la période.";
    },
  },
  {
    keywords: ["résumé", "resume", "situation", "état", "overview", "point"],
    answer: (c) => {
      const s = c.summary;
      if (!s) return "Les statistiques ne sont pas encore disponibles.";
      const rate = Math.round(s.threat_rate * 100);
      return `Situation actuelle : ${nf.format(s.total_scans)} analyses effectuées, ${nf.format(s.threats_detected)} menaces détectées (taux de ${rate}%). ${nf.format(s.pending_reports)} signalements attendent une vérification.`;
    },
  },
  {
    keywords: ["momo", "mobile money", "faux sms", "reconnaître", "reconnaitre", "identifier"],
    answer: () =>
      "Pour reconnaître un faux SMS Mobile Money :\n• L'expéditeur est un numéro mobile (6XX…) au lieu d'un short code officiel.\n• On vous demande votre code PIN ou un OTP — jamais légitime.\n• Le message crée l'urgence (« compte bloqué », « agissez maintenant »).\n• Il contient un lien inconnu. En cas de doute, vérifiez votre solde via l'application officielle.",
  },
  {
    keywords: ["pin", "code", "otp", "donné", "donne", "partagé", "victime", "arnaqué"],
    answer: () =>
      "Si vous avez communiqué votre PIN ou OTP :\n1. Changez immédiatement votre code via le menu USSD de votre opérateur.\n2. Appelez le service client officiel (MTN, Orange) pour signaler.\n3. Vérifiez vos dernières transactions.\n4. Signalez le numéro frauduleux dans CamShield pour protéger les autres.",
  },
  {
    keywords: ["éviter", "eviter", "protéger", "proteger", "conseil", "règle", "regle", "prévenir"],
    answer: () =>
      "Les règles d'or contre la fraude :\n• Ne partagez jamais votre PIN, OTP ou codes secrets.\n• Méfiez-vous de l'urgence et des gains « gratuits ».\n• Ne cliquez pas sur les liens suspects.\n• Vérifiez toujours l'expéditeur.\n• En cas de doute, appelez vous-même le service client officiel.",
  },
  {
    keywords: ["transfert", "erreur", "renvoie", "renvoyer"],
    answer: () =>
      "L'arnaque du « transfert par erreur » : un inconnu prétend vous avoir envoyé de l'argent par erreur et demande un remboursement. En réalité aucun transfert n'a eu lieu — le SMS de réception est falsifié. Vérifiez toujours votre solde réel avant d'agir, et ne renvoyez jamais d'argent sur la base d'un simple message.",
  },
  {
    keywords: ["camshield", "comment ça marche", "que fais-tu", "aide", "help"],
    answer: () =>
      "CamShield analyse les SMS et les liens pour détecter les fraudes en temps réel, en s'appuyant sur des modèles d'IA entraînés sur des arnaques camerounaises. Je peux vous expliquer les types d'arnaques, résumer la situation actuelle, et vous conseiller. Posez-moi une question ou utilisez le scanner.",
  },
];

export function answerQuestion(q: string, ctx: AssistantContext): string {
  const text = q.toLowerCase();
  for (const rule of KB) {
    if (rule.keywords.some((k) => text.includes(k))) return rule.answer(ctx);
  }
  return "Je peux vous aider sur les arnaques (faux gains, compte bloqué, OTP, transfert par erreur, faux agent), la situation actuelle des menaces, et les conseils de sécurité. Reformulez votre question ou choisissez une suggestion ci-dessous.";
}
