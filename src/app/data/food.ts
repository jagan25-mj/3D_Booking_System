/**
 * Stadium and street food by country. Descriptions are short and generic; photos and longer text
 * come from Wikipedia. Allergen notes are typical ingredients, not a vendor's declaration: always
 * check with the vendor.
 */
export interface Dish {
  id: string;
  name: string;
  wiki: string;
  cuisine: string;
  description: string;
  vegetarian: boolean;
  /** Typical allergens. */
  allergens: string[];
}

export interface Cuisine {
  id: string;
  country: string;
  flag: string;
  currency: string;
}

export const CUISINES: Cuisine[] = [
  { id: 'india', country: 'India', flag: '🇮🇳', currency: 'INR' },
  { id: 'usa', country: 'United States', flag: '🇺🇸', currency: 'USD' },
  { id: 'italy', country: 'Italy', flag: '🇮🇹', currency: 'EUR' },
  { id: 'japan', country: 'Japan', flag: '🇯🇵', currency: 'JPY' },
  { id: 'mexico', country: 'Mexico', flag: '🇲🇽', currency: 'MXN' },
  { id: 'korea', country: 'South Korea', flag: '🇰🇷', currency: 'KRW' },
  { id: 'uk', country: 'United Kingdom', flag: '🇬🇧', currency: 'GBP' },
  { id: 'france', country: 'France', flag: '🇫🇷', currency: 'EUR' },
  { id: 'australia', country: 'Australia', flag: '🇦🇺', currency: 'AUD' },
  { id: 'brazil', country: 'Brazil', flag: '🇧🇷', currency: 'BRL' },
  { id: 'spain', country: 'Spain', flag: '🇪🇸', currency: 'EUR' },
  { id: 'germany', country: 'Germany', flag: '🇩🇪', currency: 'EUR' },
  { id: 'indonesia', country: 'Indonesia', flag: '🇮🇩', currency: 'IDR' },
  { id: 'malaysia', country: 'Malaysia', flag: '🇲🇾', currency: 'MYR' },
  { id: 'uae', country: 'United Arab Emirates', flag: '🇦🇪', currency: 'AED' },
];

export const DISHES: Dish[] = [
  { id: 'biryani', name: 'Biryani', wiki: 'Biryani', cuisine: 'india', description: 'Fragrant layered rice with spices, slow-cooked with meat or vegetables.', vegetarian: false, allergens: ['dairy', 'nuts'] },
  { id: 'dosa', name: 'Dosa', wiki: 'Dosa (food)', cuisine: 'india', description: 'Crisp fermented rice-and-lentil crêpe with chutneys and sambar.', vegetarian: true, allergens: [] },
  { id: 'samosa', name: 'Samosa', wiki: 'Samosa', cuisine: 'india', description: 'Fried pastry filled with spiced potato and peas.', vegetarian: true, allergens: ['gluten'] },
  { id: 'pav-bhaji', name: 'Pav bhaji', wiki: 'Pav bhaji', cuisine: 'india', description: 'Buttery mashed-vegetable curry with soft toasted rolls, a Mumbai favourite.', vegetarian: true, allergens: ['gluten', 'dairy'] },
  { id: 'burger', name: 'Burger', wiki: 'Hamburger', cuisine: 'usa', description: 'Grilled beef patty in a bun with cheese and pickles.', vegetarian: false, allergens: ['gluten', 'dairy', 'sesame'] },
  { id: 'hot-dog', name: 'Hot dog', wiki: 'Hot dog', cuisine: 'usa', description: 'The ballpark classic: a sausage in a soft bun with mustard.', vegetarian: false, allergens: ['gluten', 'mustard'] },
  { id: 'ny-pizza', name: 'New York-style pizza', wiki: 'New York–style pizza', cuisine: 'usa', description: 'Large, thin, foldable slices.', vegetarian: true, allergens: ['gluten', 'dairy'] },
  { id: 'pizza-margherita', name: 'Pizza Margherita', wiki: 'Pizza Margherita', cuisine: 'italy', description: 'Tomato, mozzarella and basil on a wood-fired base.', vegetarian: true, allergens: ['gluten', 'dairy'] },
  { id: 'pasta', name: 'Pasta', wiki: 'Pasta', cuisine: 'italy', description: 'Fresh pasta with tomato, ragù or pesto.', vegetarian: true, allergens: ['gluten', 'egg'] },
  { id: 'sushi', name: 'Sushi', wiki: 'Sushi', cuisine: 'japan', description: 'Vinegared rice with fish or vegetables.', vegetarian: false, allergens: ['fish', 'soy', 'sesame'] },
  { id: 'ramen', name: 'Ramen', wiki: 'Ramen', cuisine: 'japan', description: 'Wheat noodles in a rich broth.', vegetarian: false, allergens: ['gluten', 'soy', 'egg'] },
  { id: 'tacos', name: 'Tacos', wiki: 'Taco', cuisine: 'mexico', description: 'Soft corn tortillas with grilled meat, salsa and lime.', vegetarian: false, allergens: [] },
  { id: 'nachos', name: 'Nachos', wiki: 'Nachos', cuisine: 'mexico', description: 'Tortilla chips with melted cheese and jalapeños.', vegetarian: true, allergens: ['dairy'] },
  { id: 'korean-fried-chicken', name: 'Korean fried chicken', wiki: 'Korean fried chicken', cuisine: 'korea', description: 'Double-fried crisp chicken, often glazed with sweet-spicy sauce.', vegetarian: false, allergens: ['gluten', 'soy'] },
  { id: 'tteokbokki', name: 'Tteokbokki', wiki: 'Tteok-bokki', cuisine: 'korea', description: 'Chewy rice cakes in a spicy gochujang sauce: classic street food.', vegetarian: true, allergens: ['soy', 'gluten'] },
  { id: 'fish-and-chips', name: 'Fish and chips', wiki: 'Fish and chips', cuisine: 'uk', description: 'Battered fried fish with thick-cut chips.', vegetarian: false, allergens: ['fish', 'gluten'] },
  { id: 'pie', name: 'Steak pie', wiki: 'Steak pie', cuisine: 'uk', description: 'The football-ground favourite, best with gravy.', vegetarian: false, allergens: ['gluten'] },
  { id: 'croissant', name: 'Croissant', wiki: 'Croissant', cuisine: 'france', description: 'Flaky butter pastry.', vegetarian: true, allergens: ['gluten', 'dairy', 'egg'] },
  { id: 'jambon-beurre', name: 'Jambon-beurre', wiki: 'Jambon-beurre', cuisine: 'france', description: 'Baguette with ham and butter: the classic Paris sandwich.', vegetarian: false, allergens: ['gluten', 'dairy'] },
  { id: 'meat-pie', name: 'Meat pie', wiki: 'Meat pie (Australia and New Zealand)', cuisine: 'australia', description: 'Hand-sized minced-beef pie with tomato sauce, an AFL and cricket staple.', vegetarian: false, allergens: ['gluten'] },
  { id: 'churrasco', name: 'Churrasco', wiki: 'Churrasco', cuisine: 'brazil', description: 'Brazilian barbecue: skewers of grilled beef and sausage.', vegetarian: false, allergens: [] },
  { id: 'pao-de-queijo', name: 'Pão de queijo', wiki: 'Pão de queijo', cuisine: 'brazil', description: 'Chewy cheese bread rolls.', vegetarian: true, allergens: ['dairy', 'egg'] },
  { id: 'bocadillo', name: 'Bocadillo', wiki: 'Bocadillo', cuisine: 'spain', description: 'Crusty sandwich, often with jamón or tortilla.', vegetarian: false, allergens: ['gluten'] },
  { id: 'bratwurst', name: 'Bratwurst', wiki: 'Bratwurst', cuisine: 'germany', description: 'Grilled sausage in a roll with mustard.', vegetarian: false, allergens: ['gluten', 'mustard'] },
  { id: 'pretzel', name: 'Pretzel', wiki: 'Pretzel', cuisine: 'germany', description: 'Soft salted Bavarian pretzel.', vegetarian: true, allergens: ['gluten'] },
  { id: 'satay', name: 'Satay', wiki: 'Satay', cuisine: 'indonesia', description: 'Grilled skewers with peanut sauce.', vegetarian: false, allergens: ['peanuts', 'soy'] },
  { id: 'nasi-lemak', name: 'Nasi lemak', wiki: 'Nasi lemak', cuisine: 'malaysia', description: 'Coconut rice with sambal, peanuts, anchovies and egg.', vegetarian: false, allergens: ['peanuts', 'fish', 'egg'] },
  { id: 'shawarma', name: 'Shawarma', wiki: 'Shawarma', cuisine: 'uae', description: 'Spit-roasted meat wrapped in flatbread with garlic sauce.', vegetarian: false, allergens: ['gluten', 'sesame'] },
  { id: 'falafel', name: 'Falafel', wiki: 'Falafel', cuisine: 'uae', description: 'Crisp chickpea fritters with tahini.', vegetarian: true, allergens: ['sesame'] },
];
