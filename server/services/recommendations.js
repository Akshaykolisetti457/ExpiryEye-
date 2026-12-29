import { FOOD_CATEGORIES } from '../utils/expiry.js';
import { generateGeminiRecipes, getAiModeInfo } from './aiService.js';

/**
 * Rule-based recipe templates matched against safe, non-expired food inventory.
 */
const RECIPE_TEMPLATES = [
  {
    id: 'tpl-milk-toast',
    title: 'Quick Cinnamon French Toast',
    prepTime: '10 mins',
    difficulty: 'Easy',
    matchKeywords: [['milk'], ['bread']],
    extraStaples: ['cinnamon', 'pinch of sugar', 'butter or oil'],
    instructions:
      'Whisk milk with a pinch of cinnamon (and egg if available). Dip bread slices briefly, then toast in a lightly greased pan until golden on both sides.',
  },
  {
    id: 'tpl-tomato-bruschetta',
    title: 'Warm Tomato Sauce Garlic Toast',
    prepTime: '12 mins',
    difficulty: 'Easy',
    matchKeywords: [['bread'], ['tomato sauce', 'tomato', 'pasta sauce', 'sauce']],
    extraStaples: ['garlic', 'olive oil', 'dried herbs'],
    instructions:
      'Toast bread slices until crisp. Warm tomato sauce with a pinch of herbs, spoon generously over the toast, and serve hot.',
  },
  {
    id: 'tpl-savory-bread-pizza',
    title: 'Skillet Bread Pizza',
    prepTime: '15 mins',
    difficulty: 'Easy',
    matchKeywords: [['bread'], ['tomato sauce', 'sauce'], ['cheese', 'milk', 'paneer']],
    extraStaples: ['oregano', 'black pepper'],
    instructions:
      'Spread tomato sauce on bread slices, sprinkle cheese or toppings if on hand, cover in a skillet over low heat until toasted and warm.',
  },
  {
    id: 'tpl-creamy-tomato-soup',
    title: 'Creamy Tomato Soup & Dippers',
    prepTime: '15 mins',
    difficulty: 'Easy',
    matchKeywords: [['tomato sauce', 'tomato'], ['milk', 'cream']],
    extraStaples: ['black pepper', 'salt', 'garlic powder'],
    instructions:
      'Simmer tomato sauce with a splash of water and gently stir in a little milk (do not boil rapidly). Serve warm alongside toasted bread strips.',
  },
  {
    id: 'tpl-warm-spiced-milk',
    title: 'Warm Cardamom / Honey Milk',
    prepTime: '5 mins',
    difficulty: 'Easy',
    matchKeywords: [['milk']],
    extraStaples: ['honey or sugar', 'cardamom or cinnamon'],
    instructions:
      'Gently heat milk until steaming (avoid boiling over). Stir in a pinch of cinnamon or cardamom and honey for a soothing evening cup.',
  },
  {
    id: 'tpl-bread-croutons',
    title: 'Crispy Herb Croutons',
    prepTime: '15 mins',
    difficulty: 'Easy',
    matchKeywords: [['bread']],
    extraStaples: ['olive oil', 'salt', 'garlic powder'],
    instructions:
      'Cube expiring bread, toss lightly with oil and herbs, and toast in a pan or oven at 180°C for 10 minutes. Store airtight for soups and salads.',
  },
  {
    id: 'tpl-yogurt-parfait',
    title: 'Fresh Yogurt Parfait Bowl',
    prepTime: '5 mins',
    difficulty: 'Easy',
    matchKeywords: [['yogurt', 'curd']],
    extraStaples: ['honey', 'oats or nuts'],
    instructions:
      'Layer fresh, non-expired yogurt with oats, fruit, or nuts and drizzle lightly with honey for a quick breakfast.',
  },
];

function matchLocalRecipes(safeFoodProducts) {
  const results = [];

  for (const tpl of RECIPE_TEMPLATES) {
    const used = [];
    for (const group of tpl.matchKeywords) {
      const hit = safeFoodProducts.find((p) => {
        const lower = p.name.toLowerCase();
        return group.some((kw) => lower.includes(kw));
      });
      if (hit && !used.find((u) => u.id === hit.id)) {
        used.push(hit);
      }
    }

    if (used.length >= tpl.matchKeywords.length) {
      const soonest = [...used].sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999))[0];
      results.push({
        id: tpl.id,
        title: tpl.title,
        prepTime: tpl.prepTime,
        difficulty: tpl.difficulty,
        ingredientsUsed: used.map((u) => `${u.name} (${u.daysRemaining === 0 ? 'expires today' : `${u.daysRemaining}d left`})`),
        extraStaples: tpl.extraStaples,
        instructions: tpl.instructions,
        urgencyNote:
          soonest.daysRemaining <= 3
            ? `Priority: uses ${soonest.name}, expiring in ${soonest.daysRemaining <= 0 ? 'today' : `${soonest.daysRemaining} day(s)`}!`
            : `Great way to use ${soonest.name} before it nears expiry.`,
        priorityScore: used.length * 10 - (soonest.daysRemaining ?? 30),
        source: 'local',
      });
    }
  }

  results.sort((a, b) => b.priorityScore - a.priorityScore);
  return results.slice(0, 4);
}

/**
 * Find duplicate-type food items so we can produce smart pairwise advice:
 * "If you have milk expiring in 2 days and another milk product expiring in 6 days,
 *  prioritize consuming the first one."
 */
function buildDuplicatePriorities(safeFoodProducts) {
  const groups = new Map();
  for (const p of safeFoodProducts) {
    const key = p.name.toLowerCase().replace(/[^a-z\s]/g, '').trim().split(/\s+/)[0];
    if (!key || key.length < 3) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }

  const insights = [];
  for (const [, items] of groups.entries()) {
    if (items.length < 2) continue;
    const sorted = [...items].sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999));
    const first = sorted[0];
    const second = sorted[1];
    insights.push({
      firstProductId: first.id,
      firstProductName: first.name,
      firstDaysRemaining: first.daysRemaining,
      secondProductId: second.id,
      secondProductName: second.name,
      secondDaysRemaining: second.daysRemaining,
      message: `You have ${first.name} expiring in ${first.daysRemaining <= 0 ? 'less than 1 day' : `${first.daysRemaining} day(s)`} and ${second.name} expiring in ${second.daysRemaining} day(s). Prioritize consuming ${first.name} first!`,
    });
  }
  return insights;
}

export async function buildRecommendations(activeProducts) {
  const safeConsumableFood = activeProducts
    .filter(
      (p) =>
        p.status === 'active' &&
        !p.isExpired &&
        !p.isMedicine &&
        FOOD_CATEGORIES.has(p.category)
    )
    .sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999));

  const expiredItems = activeProducts
    .filter((p) => p.status === 'active' && p.isExpired)
    .sort((a, b) => (a.daysRemaining ?? 0) - (b.daysRemaining ?? 0));

  const medicineItems = activeProducts
    .filter((p) => p.status === 'active' && p.isMedicine)
    .sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999));

  const wasteRiskItems = safeConsumableFood.filter(
    (p) => p.daysRemaining !== null && p.daysRemaining <= 7
  );

  const otherNonFoodSafe = activeProducts
    .filter(
      (p) =>
        p.status === 'active' &&
        !p.isExpired &&
        !p.isMedicine &&
        !FOOD_CATEGORIES.has(p.category)
    )
    .sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999));

  const consumeFirst = safeConsumableFood.map((p, index) => {
    let reason = 'Keep stored properly and plan to use before expiry.';
    if (p.daysRemaining === 0) {
      reason = 'Expires today — consume right away only if it looks, smells, and tastes normal.';
    } else if (p.daysRemaining <= 3) {
      reason = `High waste risk (${p.daysRemaining} day(s) left). Prioritize in your next meal.`;
    } else if (p.daysRemaining <= 7) {
      reason = `Expiring soon (${p.daysRemaining} days left). Plan to use this week.`;
    } else if (p.daysRemaining <= 30) {
      reason = `Upcoming expiry in ${p.daysRemaining} days. Keep visible near the front of your shelf.`;
    }
    return {
      rank: index + 1,
      product: p,
      urgency: p.daysRemaining <= 3 ? 'critical' : p.daysRemaining <= 7 ? 'high' : p.daysRemaining <= 30 ? 'medium' : 'low',
      reason,
    };
  });

  const duplicateInsights = buildDuplicatePriorities(safeConsumableFood);

  // Try Gemini recipes if configured; fallback to smart local templates
  const geminiRecipes = await generateGeminiRecipes(safeConsumableFood);
  const recipes = geminiRecipes && geminiRecipes.length > 0 ? geminiRecipes : matchLocalRecipes(safeConsumableFood);

  const estimatedWasteAtRisk = wasteRiskItems.reduce(
    (sum, item) => sum + Number(item.estimatedValue || 0),
    0
  );

  return {
    aiMode: getAiModeInfo(),
    safetyNotice:
      'ExpiryEye never recommends consuming expired food or medicines. Always inspect food before eating, and consult a qualified pharmacist or healthcare professional for any medicine expiry or usage questions.',
    consumeFirst,
    wasteRiskItems,
    estimatedWasteAtRisk: Number(estimatedWasteAtRisk.toFixed(2)),
    expiredDoNotConsume: expiredItems,
    medicineNotices: medicineItems.map((m) => ({
      product: m,
      guidance: m.isExpired
        ? 'This medicine has passed its listed expiry date. Do NOT use it based on app data — ask a licensed pharmacist about safe disposal and replacements.'
        : 'AI does not provide medical or medicine usage recommendations. Please consult a pharmacist or healthcare professional regarding this medicine and its expiry.',
    })),
    householdReminders: otherNonFoodSafe.filter((p) => p.daysRemaining <= 30),
    duplicateInsights,
    recipes,
  };
}
