// foodDatabase.js — Edamam API integration + local fallback

const EDAMAM_API_URL = 'https://api.edamam.com/api/food-database/v2/parser';

export async function searchFoods(query, profile) {
  const { edamamAppId, edamamAppKey } = profile || {};
  
  if (edamamAppId && edamamAppKey) {
    try {
      return await searchEdamam(query, edamamAppId, edamamAppKey);
    } catch (err) {
      console.warn('Edamam API error, falling back to local:', err);
      return searchLocal(query);
    }
  }
  return searchLocal(query);
}

async function searchEdamam(query, appId, appKey) {
  const url = `${EDAMAM_API_URL}?app_id=${appId}&app_key=${appKey}&ingr=${encodeURIComponent(query)}&nutrition-type=logging`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Edamam API error: ${res.status}`);
  const data = await res.json();
  
  return (data.hints || []).slice(0, 12).map(hint => {
    const food = hint.food;
    const nutrients = food.nutrients || {};
    return {
      name: food.label,
      category: food.category || 'Generic',
      calories: Math.round(nutrients.ENERC_KCAL || 0),
      protein: Math.round((nutrients.PROCNT || 0) * 10) / 10,
      carbs: Math.round((nutrients.CHOCDF || 0) * 10) / 10,
      fat: Math.round((nutrients.FAT || 0) * 10) / 10,
      fiber: Math.round((nutrients.FIBTG || 0) * 10) / 10,
      serving: '100g',
      source: 'edamam',
      image: food.image || null,
    };
  });
}

function searchLocal(query) {
  const q = query.toLowerCase();
  return LOCAL_FOODS.filter(f => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)).slice(0, 12);
}

export function getHighProteinFoods() {
  return [...LOCAL_FOODS].sort((a, b) => b.protein - a.protein).slice(0, 8);
}

export function getSuggestedFoods(proteinGap, mealTime) {
  const filtered = mealTime ? LOCAL_FOODS.filter(f => f.meals.includes(mealTime)) : LOCAL_FOODS;
  return [...filtered].sort((a, b) => b.protein - a.protein).slice(0, 6);
}

const LOCAL_FOODS = [
  { name: 'Chicken Breast', category: 'Protein', calories: 165, protein: 31, carbs: 0, fat: 3.6, serving: '100g', emoji: '🍗', meals: ['lunch', 'dinner'], source: 'local' },
  { name: 'Eggs (2 whole)', category: 'Protein', calories: 155, protein: 13, carbs: 1.1, fat: 11, serving: '2 eggs', emoji: '🥚', meals: ['breakfast', 'snack'], source: 'local' },
  { name: 'Paneer', category: 'Protein', calories: 265, protein: 18, carbs: 1.2, fat: 21, serving: '100g', emoji: '🧀', meals: ['lunch', 'dinner'], source: 'local' },
  { name: 'Dal (Moong)', category: 'Protein', calories: 105, protein: 7, carbs: 18, fat: 0.4, serving: '1 cup cooked', emoji: '🍲', meals: ['lunch', 'dinner'], source: 'local' },
  { name: 'Greek Yogurt', category: 'Protein', calories: 100, protein: 17, carbs: 6, fat: 0.7, serving: '170g', emoji: '🥛', meals: ['breakfast', 'snack'], source: 'local' },
  { name: 'Whey Protein Shake', category: 'Protein', calories: 120, protein: 24, carbs: 3, fat: 1, serving: '1 scoop', emoji: '🥤', meals: ['snack'], source: 'local' },
  { name: 'Tofu', category: 'Protein', calories: 76, protein: 8, carbs: 1.9, fat: 4.8, serving: '100g', emoji: '🫧', meals: ['lunch', 'dinner'], source: 'local' },
  { name: 'Chickpeas (Chana)', category: 'Protein', calories: 164, protein: 9, carbs: 27, fat: 2.6, serving: '1 cup cooked', emoji: '🫘', meals: ['lunch', 'dinner'], source: 'local' },
  { name: 'Salmon', category: 'Protein', calories: 208, protein: 20, carbs: 0, fat: 13, serving: '100g', emoji: '🐟', meals: ['lunch', 'dinner'], source: 'local' },
  { name: 'Almonds', category: 'Snack', calories: 579, protein: 21, carbs: 22, fat: 50, serving: '100g', emoji: '🥜', meals: ['snack'], source: 'local' },
  { name: 'Brown Rice', category: 'Carbs', calories: 112, protein: 2.6, carbs: 24, fat: 0.9, serving: '1 cup cooked', emoji: '🍚', meals: ['lunch', 'dinner'], source: 'local' },
  { name: 'Oats', category: 'Carbs', calories: 150, protein: 5, carbs: 27, fat: 2.5, serving: '1/2 cup dry', emoji: '🥣', meals: ['breakfast'], source: 'local' },
  { name: 'Banana', category: 'Fruit', calories: 105, protein: 1.3, carbs: 27, fat: 0.3, serving: '1 medium', emoji: '🍌', meals: ['breakfast', 'snack'], source: 'local' },
  { name: 'Sweet Potato', category: 'Carbs', calories: 86, protein: 1.6, carbs: 20, fat: 0.1, serving: '100g', emoji: '🍠', meals: ['lunch', 'dinner'], source: 'local' },
  { name: 'Peanut Butter', category: 'Fat', calories: 190, protein: 7, carbs: 7, fat: 16, serving: '2 tbsp', emoji: '🥜', meals: ['breakfast', 'snack'], source: 'local' },
  { name: 'Cottage Cheese (Paneer)', category: 'Protein', calories: 98, protein: 11, carbs: 3.4, fat: 4.3, serving: '100g', emoji: '🧀', meals: ['snack'], source: 'local' },
  { name: 'Sprouts', category: 'Protein', calories: 30, protein: 3, carbs: 6, fat: 0.2, serving: '1 cup', emoji: '🌱', meals: ['breakfast', 'snack'], source: 'local' },
  { name: 'Roti (Wheat)', category: 'Carbs', calories: 120, protein: 3.5, carbs: 22, fat: 2.5, serving: '1 roti', emoji: '🫓', meals: ['lunch', 'dinner'], source: 'local' },
  { name: 'Curd / Dahi', category: 'Protein', calories: 60, protein: 3.5, carbs: 5, fat: 3.3, serving: '1 cup', emoji: '🥛', meals: ['lunch', 'dinner'], source: 'local' },
  { name: 'Avocado', category: 'Fat', calories: 160, protein: 2, carbs: 9, fat: 15, serving: '1/2 avocado', emoji: '🥑', meals: ['breakfast', 'snack'], source: 'local' },
];
