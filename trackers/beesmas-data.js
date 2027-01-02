// Quests, gift boxes and prices of Beesmas 2026, read on 2026-12-27 from the wiki and from
// bssmeta.org/guides/beesmas. The game asks some players for different stickers, so check your own quest.
const BEESMAS_END = Date.UTC(2027, 2, 1, 6);
const quest = (id, name, title, needs, reward, unlocks = "") => ({ id, name, title, needs, reward, unlocks });
// Bee Bear's quests come one after another. He has no decoration, so they don't count for the gift boxes.
const BEE_BEAR = [
  quest("bee", "Bee Bear", "Quests 1 to 3", ["Beesmas Begins", "The Basics of Beesmas", "Our First Delivery, needs a Present to give"], "1 Present, 3 Gingerbread Bears, 1 Slot-Swapper"),
  quest("bee4", "Bee Bear", "Quest 4: Beesmas Is A Business", ["Make 200,000 Honey", "50,000 pollen in Spider Field", "250 Honey tokens", "25 black Bloom petals", "25 Snowflakes", "1 Gingerbread Bear", "Defeat 2 Spiders", "Buy 1 item from his catalog", "Help 1 character decorate, needs a Present to give"], "5 Tickets, 25 Gumdrops, 1 Gingerbread Bear, 1 Present"),
  quest("bee5", "Bee Bear", "Quest 5: Sticky Season", ["100,000 goo", "50 Gumdrops", "Feed 25 Strawberries to your bees", "10 Sparkles tokens", "5 stickers, trades don't count", "Put 3 stickers on the Sticker Stack", "Stick 1 sticker to your hive"], "5 Tickets, 1 Star Jelly, 1 Micro-Converter, 1 Slot-Swapper, 1 Gingerbread Bear"),
  quest("bee6", "Bee Bear", "Quest 6: Snow Swappers", ["200,000 pollen in Clover Field", "100,000 pollen in Pineapple Patch", "100 Snowflakes", "20 stacks of field boosts", "Collect 1 Slot-Swapper", "Use 1 Slot-Swapper", "Discover 1 hive combo", "Admire Black Bear's Honey Wreath"], "5 Tickets, 1 Bloom Shaker, 1 Present, 2 Gingerbread Bears"),
  quest("bee7", "Bee Bear", "Quest 7: Up On The Bamboo Top", ["500,000 pollen from white flowers", "500,000 pollen in Bamboo Field", "Defeat 25 Rhino Beetles", "Grow 20 Bamboo Shoots", "10 Field Dice", "5 Neonberries", "25 Snowflakes", "Give 2 Presents"], "5 Tickets, 1 Rune Shard, 1 Neonberry, 2 Gingerbread Bears"),
  quest("bee8", "Bee Bear", "Quest 8: Beesmas Is Beaming", ["1.5M pollen in Sunflower Field", "Level up Sunflower Beams 10 times", "100 Sunflower Seeds", "10 tokens from Sticker Sprouts", "10 Oil", "10 Gingerbread Bears", "Check the Gingerbread House 2 times", "Buy 2 items from his catalog"], "5 Tickets, 25 Honeysuckle, 2 Gingerbread Bears, 1 Present"),
  quest("bee9", "Bee Bear", "Quest 9: Catching The Festive Feeling", ["3M pollen from red flowers", "Catch 50 lobs", "Pop 1 level 6+ Bloom", "50 violet Bloom petals", "25 Stingers", "Level up the Rosebud to level 6", "Defeat 50 brambles", "Defeat 10 Scorpions", "8 tokens from Brown Bear's Stockings"], "5 Tickets, 1 Slot-Swapper, 3 Magic Beans, 2 Gingerbread Bears"),
  quest("bee10", "Bee Bear", "Quest 10: Hero Of The Honeydays", ["7.5M pollen from white flowers", "1M pollen in Pine Tree Forest", "10,000 damage with Brave Bees", "2 hours of Invigorating Nectar", "Complete 25 anomalies", "250 Bitterberries", "10,000 damage with the Firebrand in Retro Swarm", "Round 8 in Retro Swarm", "Rank up your Bamboo anomaly to rank 4", "Defeat 3 Werewolves", "Defeat a level 7+ Snowbear", "Give 5 Presents"], "1 Ticket Voucher, 1 Festive Planter, 1 Rune Shard, 2 Gingerbread Bears, 1 Present"),
];
const QUESTS = [
  quest("mother", "Mother Bear", "Gingerbread House", ["10,000 pollen in Sunflower Field", "100 Treat tokens", "100 Strawberries", "100 Blueberries", "100 Gumdrops", "10 Moon Charms"], "5 Tickets, 5 Neonberries, 1 Gingerbread Bear", "Gingerbread House, 1 Gingerbread Bear every 2 hours"),
  quest("black", "Black Bear", "Honey Wreath", ["Make 5,000 Honey", "2,500 white pollen", "Catch 25 Bloom petals", "25 Honey tokens", "10 tokens from leaves", "10 Snowflakes"], "5 Tickets, 3 Field Dice, 10 Snowflakes", "Honey Wreath, every 30 minutes"),
  quest("brown", "Brown Bear", "Stockings", ["1M pollen in Clover Field", "500 ability tokens", "250 tokens from Sprouts", "25 Bitterberries", "5 Field Dice", "5 Micro-Converters"], "10 Tickets, 1 Star Jelly, 1 Gingerbread Bear", "Stockings, a beequip every hour"),
  quest("panda", "Panda Bear", "Snowbear", ["Defeat 5 Spiders", "Defeat 5 Vicious Bees", "5 Gingerbread Bears", "100 Snowflake tokens", "Earn 1 Battle Badge", "Give 6 Blueberries"], "Not seen yet", "Snowbear Summoner, every 90 minutes"),
  quest("polar", "Polar Bear", "Beesmas Feast", ["10M pollen in Pumpkin Patch", "2 hours of Satisfying Nectar", "10 Puffshrooms in Pumpkin Patch", "10 Puffshrooms in Strawberry Field", "1 Rare Puffshroom", "500 Sunflower Seeds", "10 Gingerbread Bears"], "10 Tickets, 10 Neonberries, 3 Gingerbread Bears", "Beesmas Feast, every 90 minutes"),
  quest("science", "Science Bear", "Beesmas Lights", ["400,000 pollen with the Pulsar", "150,000 pollen with the Electro-Magnet", "Level up Sunflower Beams 10 times", "Give a bee a mutation 5 times", "Discover any hive combo", "Chase 77 Fireflies", "The sticker it asks you for"], "10 Tickets, 10 Neonberries, 25 Snowflakes", "Beesmas Lights"),
  quest("dapper", "Dapper Bear", "Samovar", ["25M blue pollen", "8 hours of Refreshing Nectar", "8 hours of Comforting Nectar", "500 tokens from planters", "50 green Bloom petals", "Discover Leafy Landmines: Bomber, Looker, Rascal", "5 of one leaf sticker", "1 bee sticker", "1 Yellow Coffee Mug sticker"], "1 Ticket Planter, 1 Nectar Shower Vial, 5 Magic Beans", "Samovar, every 6 hours"),
  quest("bucko", "Bucko Bee", "Snow Machine", ["500M pollen in Bamboo Field", "1,000 Snowflakes", "500 blue Bloom petals", "100 cyan Bloom petals", "Grow 50 Bamboo Shoots", "10 Blue Extracts from Bamboo Shoots", "Discover Explosively Cool: Cool, Bomber, Cool", "Discover Blue Team Go!: Bucko, Bumble, Cool"], "25 Tickets, 10 Blue Extracts, 1 Swirled Wax, a Snowglobe", "Snow Machine, every 2 hours"),
  quest("riley", "Riley Bee", "Honeyday Candles", ["500M pollen in Rose Field", "100 Soft Wax", "1 hour of Flame Heat", "Defeat 10 Fire Ants", "Defeat 500 brambles", "10 Red Extracts from the Rosebud", "Discover Red Team Go!: Rad, Rascal, Riley", "Discover Mischief Maker: three Rascals"], "25 Tickets, 10 Red Extracts, 1 Caustic Wax, 5 Gingerbread Bears", "Honeyday Candles, 3 waxes every 4 hours"),
  quest("onett", "Onett", "Yard Art on The Lid", ["100M pollen in Mountain Top Field", "250 stacks of Inspire", "Catch 250 lobs", "Activate 25 anomalies", "Retro Swarm with a hive combo, round 10", "Hive Combo Hotshot Badge", "1 Shining, Black or Cyan Star sticker"], "1 Ticket Voucher, 1 Festive Planter, 5 Slot-Swappers, 1 Super Smoothie", "Lid Art, every 8 hours"),
  quest("stick", "Stick Bug", "Nymph Hats", ["5B pollen in Pineapple Patch", "2B pollen in Bamboo Field", "5,000 tokens from Stick Bug", "4,000 tokens from Defense Totems", "Defeat 50 Tenacious Brambles", "Discard 50 beequips", "Defeat 10 Cogmowers", "1 Walking Stick Nymph sticker"], "250B Honey, 1 Turpentine, 5 Swirled Wax, 5 Loaded Dice, 10 Gingerbread Bears, a Pinecone"),
  quest("robo", "Robo Bear", "Party Cake", ["134M goo", "512 Cogs", "64 rounds at round 5 or higher", "Activate 32 hive combos in the challenge", "Defeat 8 Golden Cogmowers", "4 Make Honey quests", "2 Mountain Top and 2 Convert Pollen quests", "Buy Autocomplete and DDoS", "The sticker it asks you for"], "64 Tickets, 16 Hard Wax, 32 Neonberries, 2 Super Smoothies", "Robo Party Cake, every 3 hours"),
  quest("honey", "Honey Bee", "Honey Wreath?", ["Make 999,999,999 Honey", "99,999 honey conversion links", "99,999 Honey tokens", "9,999 tokens from Honeystorms", "999 yellow Bloom petals", "999 Honey tokens in Hub Field", "999 Honey Gift lobs", "Discover The Handsome: three Honey Bees", "1 Honey Bee Bear sticker"], "99 Tickets, 1M Treats, 9 Gingerbread Bears, Pink Shades", "A stronger Honey Wreath"),
  quest("spirit", "Spirit Bear", "Galentine's Shrine", ["4B white pollen", "40M goo in Rose Field", "4,000 white Bloom petals", "1,100 tokens from wild Windy Bee", "400 lob bounces", "Share 400 Jelly Bean tokens", "Match 80 Memory Match pairs", "Grow a Rosebud to level 10", "Donate 1 Star Jelly to the Wind Shrine", "The sticker it asks you for"], "12B Honey, 1 Festive Planter, 10 Soft Wax, 100 Snowflakes"),
  quest("gummy", "Gummy Bear", "Goo Years Beacon", ["1T goo from white flowers", "Use 2,500 Gumdrops", "1,000 Gummy Bee abilities", "500 lobs from Bubblegum Grenades", "5,000 bomb lobs", "Sunflower Beams 250 times, and level 13 once", "2.5M Rocket Launcher damage", "10 Collect Goo quests with Robo Bear", "25 uses of each cannon", "Discover Goo Unit: Honey, Brave, Gummy"], "10T Honey, 100 Tickets, 5 Caustic Wax, 50 Glue, a Candy Ring", "Gummy Beacon, every 8 hours"),
];
const BOXES = [
  [3, "Flamingo", "Between Black Bear and Sunflower Field", "5 Neonberries, 3 Pink Balloons, 1 Slot-Swapper, 25 Gumdrops, 30 Snowflakes"],
  [4, "Pistachio", "On top of the Blue HQ", "10 Jelly Beans, 5 Micro-Converters, 1 Slot-Swapper, 3 Magic Beans, 2 Gingerbread Bears"],
  [5, "Lilac", "Next to the Brave Bee Gate, in front of the Pro Shop", "10 Neonberries, 40 Snowflakes, 1 Purple Potion, 5 Bloom Shakers, 1 Rune Shard"],
  [6, "Saffron", "On top of the entrance to Dapper Bear's Shop", "1 Ticket Voucher, 40 Honeysuckles, 1 Slot-Swapper, 4 Gingerbread Bears, 20 Enzymes"],
  [7, "Azure", "Cloud Obby, behind Polar Bear", "1 Gifted Silver Egg, 1 Swirled Wax, 20 Blue Extracts, 100 Blueberries, 1 Comforting Vial, 50 Snowflakes"],
  [8, "Puffy", "Right of the Ant Challenge, by the ladder in the back", "3 Loaded Dice, 1 Festive Pufferfish sticker, 3 Rune Shards, 25 Coconuts, 6 Gingerbread Bears, 1 Black Balloon"],
  [9, "Pectin", "In a cave near the Gummy Bee Egg", "5 Caustic Wax, 25 Neonberries, 500 Gumdrops, 3 Slot-Swappers, 10 Glue, 50 Snowflakes"],
  [10, "Rainbow", "Next to Spirit Bear, by the Coconut Field", "5 Swirled Wax, 3 Rune Shards, 3 Sticker Planters, 3 Nectar Shower Vials, 25 Jelly Beans, 50 Snowflakes"],
  [11, "Forest", "Between the Badge Bearer's Guild and the Sticker Stack", "1 Pinecone, 5 Gingerbread Bears, 3 Slot-Swappers, 20 Magic Beans, 20 Bloom Shakers, 50 Whirligigs"],
  [12, "Mythic", "In the Red HQ, next to Riley Bee", "1 Mythic Egg, 1 Peppermint Antennas, 10 Purple Potions, 10 Blue and 10 Red Extracts, 5 Gingerbread Bears, 3 Rune Shards"],
  [13, "Festive", "Behind Onett's Lid Art", "1 Festive Wreath, 1 Festive Planter, 1 Festive Bean, 10 Enzymes, 10 Oils, 10 Snowflakes"],
  [14, "Corrugated", "At the end of the Hive Hub obby", "1 Offline Voucher, 10 Hard Wax, 1 Gifted Gold Egg, 3 Ticket Planters, 3 Rune Shards, 5 Gingerbread Bears"],
  [16, "Mondo", "On top of the Mountain Top Shop", "Not known yet"],
];
// The buff each ornament gives until the event ends. All but Robo Bear's and Gummy Bear's also add
// +25% Convert Rate, and most add +25% capacity in that character's field.
// Buffs of 2026, from the wiki's Present/2026 page. Brown Bear's and Robo Bear's are from cixgaming's guide.
const ORNAMENTS = {
  "Black Bear": "+5% Honey Per Pollen", "Mother Bear": "+10% Bee Gather Pollen", "Brown Bear": "+20% Bomb Pollen", "Panda Bear": "+5% Bee Attack",
  "Science Bear": "+25% Convert Rate at Hive", "Polar Bear": "+3% Colorless Bee Pollen", "Dapper Bear": "+5% Nectar",
  "Onett": "+20% Tool Pollen, Super Smoothie buff", "Spirit Bear": "+5% Bee Ability Pollen, starts a Snow Storm",
  "Robo Bear": "+10% Capacity, 5 Robo Passes", "Riley Bee": "+15% Flame Pollen, needs a Translator", "Bucko Bee": "+15% Bubble Pollen, needs a Translator",
  "Stick Bug": "+5% Gifted Bee Pollen, starts the Stick Bug Challenge, needs a Translator", "Honey Bee": "+10% Honey From Tokens, wear the Honey Mask",
  "Gummy Bear": "+10% Capacity, after its Beesmas quest", "Bubble Bee Man": "Not known yet, after everyone else has one",
};
const GIVE_FIRST = {
  blue: ["Bucko Bee", "Robo Bear", "Black Bear", "Stick Bug", "Spirit Bear", "Science Bear", "Mother Bear", "Gummy Bear", "Honey Bee"],
  red: ["Robo Bear", "Stick Bug", "Spirit Bear", "Black Bear", "Panda Bear", "Mother Bear", "Riley Bee", "Honey Bee"],
  white: ["Robo Bear", "Stick Bug", "Spirit Bear", "Polar Bear", "Mother Bear", "Black Bear", "Honey Bee", "Gummy Bear"],
};
// The order bssmeta.org gives for the quests. Everyone starts with Bee Bear and the same six.
const QUEST_FIRST = Object.fromEntries(Object.entries({
  blue: ["bucko", "dapper", "onett", "riley", "stick", "spirit", "honey", "robo", "gummy"],
  red: ["riley", "dapper", "onett", "spirit", "bucko", "stick", "honey", "robo", "gummy"],
  white: ["dapper", "spirit", "riley", "stick", "bucko", "onett", "honey", "gummy", "robo"],
}).map(([hive, rest]) => [hive, ["mother", "black", "brown", "panda", "polar", "science", ...rest]]));
// What to buy first, from cixgaming's guide to the catalog of 2026.
const BUY_FIRST = Object.fromEntries(Object.entries({
  blue: ["Winter Princess Pack", "Drummer Boy Bundle", "Battlecry Bundle", "Star Treat", "50 Super Smoothies", "Silent Night Bundle", "Wonderful Turpentine", "Beesmas Tree Bundle", "Purpleasant Pack", "Slot-Swappers", "Puppy's Reindeer Antlers", "Diamond Egg", "Mythic Egg", "Beesmas Bean Bundle"],
  red: ["Battlecry Bundle", "Drummer Boy Bundle", "Star Treat", "50 Super Smoothies", "Beesmas Bean Bundle", "Wonderful Turpentine", "Beesmas Tree Bundle", "Purpleasant Pack", "Slot-Swappers", "Diamond Egg", "Mythic Egg", "Silent Night Bundle", "Winter Princess Pack", "Puppy's Reindeer Antlers"],
  white: ["Battlecry Bundle", "Drummer Boy Bundle", "Star Treat", "50 Super Smoothies", "Wonderful Turpentine", "Beesmas Bean Bundle", "Beesmas Tree Bundle", "Purpleasant Pack", "Slot-Swappers", "Diamond Egg", "Mythic Egg", "Silent Night Bundle", "Winter Princess Pack", "Puppy's Reindeer Antlers"],
}).map(([hive, rest]) => [hive, ["Present", "Sticky Bundle", "Season's Assortment", "Red Balloon Bundle", "Moondust Bundle", "Festive Planter", "Big Boostin' Bundle", ...rest,
  "Beesmas Blooms", "Gifted Silver Egg", "Wavy Festive Hive Skin", "Random Beesmas Light", "Flying Festive Bee Sticker", "Runes of Ruin", "Silver Egg", "Gold Egg", "Gifted Gold Egg", "Gifted Mythic Egg", "Gifted Diamond Egg"]]));
// Name, contents, Snowflakes, Gingerbread Bears.
const CATALOG = [
  ["Present", "Give it to a character for an ornament", 250, 10],
  ["Moondust Bundle", "1 Glitter, 10 Moon Charms, 1 Royal Jelly", 25, 0],
  ["Slot-Swappers", "3 Slot-Swappers", 33, 3],
  ["Red Balloon Bundle", "3 Red Balloons, 10 Red Extracts, 100 Strawberries, 1 Rascal Bee Jelly", 0, 5],
  ["Sticky Bundle", "200 Gumdrops, 3 Glue, 5 Royal Jelly, 1 Marshmallow Bee", 100, 4],
  ["Season's Assortment", "5 each of Oil, Enzymes, Hard Wax, Field Dice and Micro-Converters", 50, 5],
  ["Battlecry Bundle", "1 Toy Horn, 25 Stingers, 5 Ant Passes, 3 Robo Passes, 1 Gifted Rage Bee Egg", 0, 25],
  ["Festive Planter", "1 Festive Planter", 750, 0],
  ["Beesmas Blooms", "25 Bloom Shakers", 0, 75],
  ["Winter Princess Pack", "1 Snow Tiara, 1 Nectar Shower Vial, 3 Star Jelly, 3 White Balloons, 1 Diamond Bee Jelly", 3000, 0],
  ["Drummer Boy Bundle", "1 Toy Drum, 10 Loaded Dice, 25 Tropical Drinks, 50 Neonberries, 1 Gifted Demo Bee Egg", 1000, 100],
  ["Runes of Ruin", "10 Rune Shards, 10 Caustic Wax, 10 Atomic Treats, 1 Invigorating Vial, 1 Demon Bee Jelly", 0, 200],
  ["Silent Night Bundle", "10 Swirled Wax, 10 Night Bells, 100 Honeysuckle, 1 Black Balloon, 1 Gifted Exhausted Bee Egg", 7500, 75],
  ["Beesmas Tree Bundle", "10 Super Smoothies, 1 Beesmas Tree Hat, 10 Glitter, 50 Whirligigs, 50 Neonberries", 150, 150],
  ["Big Boostin' Bundle", "10 Purple Potions, 10 Glitter, 10 Bloom Shakers, 5 White Balloons, 5 Marshmallow Bees", 1000, 50],
  ["Purpleasant Pack", "25 Purple Potions, 50 Red and 50 Blue Extracts, 10 Slot-Swappers, 1 Motivating Vial", 10000, 0],
  ["Beesmas Bean Bundle", "5 Festive Beans, 25 Magic Beans, 100 Jelly Beans", 25000, 0],
  ["Puppy's Reindeer Antlers", "A beequip for Puppy Bee", 0, 150],
  ["Wonderful Turpentine", "1 Turpentine, 10 Caustic Wax, 10 Swirled Wax, 10 Festive Planters, 25 Rune Shards, 50 Bloom Shakers", 25000, 250],
  ["Silver Egg", "1 Silver Egg", 25, 5], ["Gold Egg", "1 Gold Egg", 0, 10], ["Diamond Egg", "1 Diamond Egg", 1000, 0],
  ["Mythic Egg", "A random Mythic bee", 500, 100], ["Gifted Silver Egg", "1 Gifted Silver Egg", 2500, 10],
  ["Gifted Gold Egg", "1 Gifted Gold Egg", 0, 100], ["Gifted Diamond Egg", "1 Gifted Diamond Egg", 15000, 0],
  ["Gifted Mythic Egg", "A random Gifted Mythic bee", 10000, 150], ["Star Treat", "Makes a bee Gifted", 10000, 0],
  ["50 Super Smoothies", "Enough for a Tide Popper, Dark Scythe or Gummyballer", 0, 500],
  ["Random Beesmas Light", "A light sticker in a random color", 400, 0], ["Wavy Festive Hive Skin", "A hive skin", 2500, 10],
  ["Flying Festive Bee Sticker", "A sticker", 20000, 0],
];
