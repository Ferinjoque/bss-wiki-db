This piece of content contains information obtained through datamining.

Due to the nature of the information, details may be inaccurate or outdated.

Brown Bear

[Brown]

Overview

Species

Quest Bear

Location

Near the Clover Field and the Wealth Clock.

Bee Prerequisites

None

Color Scheme

| Fur / #634929 | Fur Shade / #554026 |
| --- | --- |
| Snout / #634929 / #C8A77F | Torso / #785d3d |
| Arms / #94744e | Legs / #634b2f |

Brown Bear is a quest giver and one of eight permanent bears that can be accessed in the game, the others being Black Bear, Mother Bear, Panda Bear, Science Bear, Dapper Bear, Polar Bear, and Spirit Bear. He is located behind the Clover Field and next to the Wealth Clock and the Top Brown Bear Helpers leaderboard. His quests primarily focus on collecting pollen from randomized fields. After initiating a quest, a new one will be available in 1 hour.

## Quests

Brown Bear is an infinite quest giver. His quests requires collecting pollen from a selection of fields, scaling up in difficulty the more the player completes, with the reward also getting bigger the more difficult it gets. Certain quests are only given if the player has reached a minimum number of bees.

### Scaling

The amount of quests the player has to collect from a field is defined by the function

P

(

x

)

{\displaystyle P(x)}

, where

x

{\displaystyle x}

is a hard-coded number that is different for each quest. The value of

P

(

x

)

{\displaystyle P(x)}

scales with the number of Brown Bear quests the player has done.

The function

P

(

x

)

{\displaystyle P(x)}

is defined as follows:

- Let / c / n / t / {\displaystyle cnt} / be the number of Brown Bear quests the player has done as of claiming the quest.
- We define 3 variables:
  - b / a / s / e / = / ⌊ / 2500 / × / x / + / 0.5 / 100 / ⌋ / × / 100 / {\displaystyle base=\left\lfloor {\frac {2500\times x+0.5}{100}}\right\rfloor \times 100}
  - i / n / c / = / ⌊ / 5000 / × / x / + / 0.5 / 100 / ⌋ / × / 100 / {\displaystyle inc=\left\lfloor {\frac {5000\times x+0.5}{100}}\right\rfloor \times 100}
  - m / a / x / = / ⌊ / 10000000000000 / × / x / + / 0.5 / 100 / ⌋ / × / 100 / {\displaystyle max=\left\lfloor {\frac {10000000000000\times x+0.5}{100}}\right\rfloor \times 100}
- Then, we take the following steps:
  - b / a / s / e / P / o / l / l / e / n / = / b / a / s / e / + / c / n / t / × / i / n / c / {\displaystyle basePollen=base+cnt\times inc}
  - Let / s / c / a / l / i / n / g / {\displaystyle scaling} / be equal to:
    - ( / c / n / t / 1000 / ) / 4 / {\displaystyle {({\frac {cnt}{1000}})}^{4}} / if / c / n / t / 1000 / < / 1 / {\displaystyle {\frac {cnt}{1000}}<1}
    - ( / c / n / t / 1000 / ) / 2 / {\displaystyle {({\frac {cnt}{1000}})}^{2}} / otherwise
  - r / e / q / u / i / r / e / d / P / o / l / l / e / n / = / b / a / s / e / P / o / l / l / e / n / + / ( / m / a / x / − / b / a / s / e / P / o / l / l / e / n / ) / × / s / c / a / l / i / n / g / {\displaystyle requiredPollen=basePollen+(max-basePollen)\times scaling}
  - i / n / t / e / r / v / a / l / = / 10 / max / ( / ⌊ / log / 10 / ⁡ / ( / r / e / q / u / i / r / e / d / P / o / l / l / e / n / ) / ⌋ / − / 1 / , / 1 / ) / {\displaystyle interval=10^{\max(\left\lfloor \log _{10}(requiredPollen)\right\rfloor -1,1)}}
  - r / o / u / n / d / e / d / P / o / l / l / e / n / = / ⌊ / r / e / q / u / i / r / e / d / P / o / l / l / e / n / i / n / t / e / r / v / a / l / + / 0.5 / ⌋ / × / i / n / t / e / r / v / a / l / {\displaystyle roundedPollen=\left\lfloor {\frac {requiredPollen}{interval}}+0.5\right\rfloor \times interval}
  - The function returns / r / o / u / n / d / e / d / P / o / l / l / e / n / {\displaystyle roundedPollen} / .

### Possible quests

There are a total of 41 different quests Brown Bear can give.

| Quest name | Minimum number of / bees required | Requirements |
| --- | --- | --- |
| Brown Bear: Sun-Dand | 0 | Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Sunflower Field. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Dandelion Field. |
| Brown Bear: Mush-Clove | 0 | Collect / P / ( / 0.5 / ) / {\displaystyle P(0.5)} / Pollen from Clover Field. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Mushroom Field. |
| Brown Bear: Bluf-Clove | 0 | Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Pollen from Clover Field. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Blue Flower Field. |
| Brown Bear: White-Mush | 0 | Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / White Pollen. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Mushroom Field. |
| Brown Bear: White-Bluf | 0 | Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / White Pollen. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Blue Flower Field. |
| Brown Bear: Solo-Clove | 15 | Collect / P / ( / 1 / ) / {\displaystyle P(1)} / Pollen from Clover Field. |
| Brown Bear: Straw-Spide | 5 | Collect / P / ( / 0.5 / ) / {\displaystyle P(0.5)} / Pollen from Strawberry Field. / Collect / P / ( / 0.5 / ) / {\displaystyle P(0.5)} / Pollen from Spider Field. |
| Brown Bear: Bamb-Spide | 5 | Collect / P / ( / 0.5 / ) / {\displaystyle P(0.5)} / Pollen from Bamboo Field. / Collect / P / ( / 0.5 / ) / {\displaystyle P(0.5)} / Pollen from Spider Field. |
| Brown Bear: White-Bamb-Mush | 5 | Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / White Pollen. / Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Bamboo Field. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Mushroom Field. |
| Brown Bear: Red-Straw-Sun | 5 | Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Red Pollen. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Strawberry Field. / Collect / P / ( / 0.2 / ) / {\displaystyle P(0.2)} / Pollen from Sunflower Field. |
| Brown Bear: Blue-Clov-Spide | 5 | Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Blue Pollen. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Clover Field. / Collect / P / ( / 0.2 / ) / {\displaystyle P(0.2)} / Pollen from Spider Field. |
| Brown Bear: Solo-Spide | 5 | Collect / P / ( / 1.1 / ) / {\displaystyle P(1.1)} / Pollen from Spider Field. |
| Brown Bear: Solo-Straw | 5 | Collect / P / ( / 1.1 / ) / {\displaystyle P(1.1)} / Pollen from Strawberry Field. |
| Brown Bear: Solo-Bamb | 5 | Collect / P / ( / 1.1 / ) / {\displaystyle P(1.1)} / Pollen from Bamboo Field. |
| Brown Bear: Blue-Pinap-Clov | 10 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / Blue Pollen. / Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Pollen from Pineapple Patch. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Clover Field. |
| Brown Bear: Red-Pinap-Dand | 10 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / Red Pollen. / Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Pollen from Pineapple Patch. / Collect / P / ( / 0.2 / ) / {\displaystyle P(0.2)} / Pollen from Dandelion Field. |
| Brown Bear: Pinap-Bamb | 10 | Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Pollen from Pineapple Patch. / Collect / P / ( / 0.5 / ) / {\displaystyle P(0.5)} / Pollen from Bamboo Field. |
| Brown Bear: Pinap-Straw | 10 | Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Pollen from Pineapple Patch. / Collect / P / ( / 0.5 / ) / {\displaystyle P(0.5)} / Pollen from Strawberry Field. |
| Brown Bear: Solo-Cact | 15 | Collect / P / ( / 1.1 / ) / {\displaystyle P(1.1)} / Pollen from Cactus Field. |
| Brown Bear: White-Cact-Sun | 15 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / White Pollen. / Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Pollen from Cactus Field. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Sunflower Field. |
| Brown Bear: Blue-Pump-Bluf | 15 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / Blue Pollen. / Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Pollen from Pumpkin Patch. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Blue Flower Field. |
| Brown Bear: Red-Cact-Rose | 15 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / Red Pollen. / Collect / P / ( / 0.5 / ) / {\displaystyle P(0.5)} / Pollen from Cactus Field. / Collect / P / ( / 0.5 / ) / {\displaystyle P(0.5)} / Pollen from Rose Field. |
| Brown Bear: Blue-Pine-Mush | 15 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / Blue Pollen. / Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Pollen from Pine Tree Forest. / Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Mushroom Field. |
| Brown Bear: White-Pine-Straw | 15 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / White Pollen. / Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Pollen from Pine Tree Forest. / Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Strawberry Field. |
| Brown Bear: White-Rose-Bamb | 15 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / White Pollen. / Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Pollen from Rose Field. / Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Bamboo Field. |
| Brown Bear: Red-Pump-Dand | 15 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / Red Pollen. / Collect / P / ( / 0.6 / ) / {\displaystyle P(0.6)} / Pollen from Pumpkin Patch. / Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Dandelion Field. |
| Brown Bear: Red-Mount-Mush | 25 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / Red Pollen. / Collect / P / ( / 0.7 / ) / {\displaystyle P(0.7)} / Pollen from Mountain Top Field. / Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Mushroom Field. |
| Brown Bear: Blue-Mount-Bluf | 25 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / Blue Pollen. / Collect / P / ( / 0.7 / ) / {\displaystyle P(0.7)} / Pollen from Mountain Top Field. / Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Blue Flower Field. |
| Brown Bear: Solo-Mount | 25 | Collect / P / ( / 1.2 / ) / {\displaystyle P(1.2)} / Pollen from Mountain Top Field. |
| Brown Bear: Mount-Spide-Rose-Pinap | 25 | Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Mountain Top Field. / Collect / P / ( / 0.2 / ) / {\displaystyle P(0.2)} / Pollen from Spider Field. / Collect / P / ( / 0.2 / ) / {\displaystyle P(0.2)} / Pollen from Rose Field. / Collect / P / ( / 0.2 / ) / {\displaystyle P(0.2)} / Pollen from Pineapple Patch. |
| Brown Bear: Mount-Bamb-Pump-Sun | 25 | Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Mountain Top Field. / Collect / P / ( / 0.2 / ) / {\displaystyle P(0.2)} / Pollen from Bamboo Field. / Collect / P / ( / 0.2 / ) / {\displaystyle P(0.2)} / Pollen from Pumpkin Patch. / Collect / P / ( / 0.2 / ) / {\displaystyle P(0.2)} / Pollen from Sunflower Field. |
| Brown Bear: Blue-Coco-Bluf | 35 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / Blue Pollen. / Collect / P / ( / 0.7 / ) / {\displaystyle P(0.7)} / Pollen from Coconut Field. / Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Blue Flower Field. |
| Brown Bear: Red-Coco-Mush | 35 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / Red Pollen. / Collect / P / ( / 0.7 / ) / {\displaystyle P(0.7)} / Pollen from Coconut Field. / Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Mushroom Field. |
| Brown Bear: White-Pepp-Pinap | 35 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / White Pollen. / Collect / P / ( / 0.7 / ) / {\displaystyle P(0.7)} / Pollen from Pepper Patch. / Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Pineapple Patch. |
| Brown Bear: White-Pepp-Bamb | 35 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / White Pollen. / Collect / P / ( / 0.7 / ) / {\displaystyle P(0.7)} / Pollen from Pepper Patch. / Collect / P / ( / 0.4 / ) / {\displaystyle P(0.4)} / Pollen from Bamboo Field. |
| Brown Bear: Coco-Pepp-Clove-Pine | 35 | Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Coconut Field. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Pepper Patch. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Clover Field. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Pine Tree Forest. |
| Brown Bear: Coco-Mount-Cact-Rose | 35 | Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Coconut Field. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Mountain Top Field. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Cactus Field. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Rose Field. |
| Brown Bear: Solo-Coco | 35 | Collect / P / ( / 1.2 / ) / {\displaystyle P(1.2)} / Pollen from Coconut Field. |
| Brown Bear: Solo-Stump | 40 | Collect / P / ( / 1.2 / ) / {\displaystyle P(1.2)} / Pollen from Stump Field. |
| Brown Bear: Red-Stump-Mush | 40 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / Red Pollen. / Collect / P / ( / 0.7 / ) / {\displaystyle P(0.7)} / Pollen from Stump Field. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Mushroom Field. |
| Brown Bear: Blue-Stump-Rose | 40 | Collect / P / ( / 0.8 / ) / {\displaystyle P(0.8)} / Red Pollen. / Collect / P / ( / 0.7 / ) / {\displaystyle P(0.7)} / Pollen from Stump Field. / Collect / P / ( / 0.3 / ) / {\displaystyle P(0.3)} / Pollen from Rose Field. |

## Rewards

Each quest always rewards 1 Ticket, and increasing amounts of [Royal Jelly] Royal Jellies and Honey depending on the difficulty of the current quest. Every 3 quests, the player is also rewarded 3 Jelly Beans. Certain thresholds may reward other items as well.

The amount of [Royal Jelly] Royal Jellies rewarded can be found using the below table.

| Number of quests completed | Royal Jelly amount |
| --- | --- |
| 0-5 | 1 |
| 6-15 | 2 |
| 16-25 | 3 |
| 26-30 | 5 |
| 31-40 | 10 |
| 41-50 | 20 |
| 51-60 | 30 |
| 61-75 | 50 |
| 76-100 | 100 |
| 101-110 | 125 |
| 111-120 | 150 |
| 121-125 | 250 |
| 126-150 | 500 |
| 151-200 | 750 |
| 201-225 | 1,000 |
| 226-250 | 1,500 |
| 251-300 | 2,000 |
| 301-350 | 3,000 |
| 351-400 | 5,000 |
| 401-450 | 7,500 |
| 451-500 | 10,000 |
| 501-525 | 12,500 |
| 526-550 | 15,000 |
| 551-575 | 25,000 |
| 576-600 | 50,000 |
| 601-700 | 100,000 |
| 701-800 | 250,000 |
| 801-900 | 500,000 |
| 901-1,000 | 1,000,000 |
| 1,001-1,250 | 1,250,000 |
| 1,251-1,500 | 1,500,000 |
| 1,501-2,000 | 2,000,000 |
| 2,001-2,250 | 2,250,000 |
| 2,251-2,500 | 2,500,000 |

Every known milestone is listed below. Bolded quest numbers are special milestones that Brown Bear notifies the player about in their dialogue.

| Quest Number | Reward |
| --- | --- |
| 5 | 3 Field Dice |
| 10 | 5 Micro-Converters |
| 15 | 5 Field Dice |
| 20 | [Bitterberry] 25 Bitterberries |
| 25 | 1 Silver Egg |
| 30 | 5 Micro-Converters |
| 35 | 1 Oil |
| 40 | [Bitterberry] 50 Bitterberries |
| 45 | 1 Enzymes |
| 50 | 1 Gold Egg |
| 55 | 1 Magic Bean |
| 60 | [Bitterberry] 50 Bitterberries |
| 65 | 5 Field Dice |
| 70 | 5 Micro-Converters |
| 75 | 1 Diamond Egg |
| 80 | 10 Micro-Converters |
| 85 | 1 Tropical Drink |
| 90 | 1 Star Jelly |
| 95 | 100 Gumdrops |
| 100 | 1 Mythic Egg |
| 105 | 1 Oil |
| 111 | [Box-O-Frogs] 5 Boxes-O-Frogs |
| 115 | 1 Enzymes |
| 120 | 1 Magic Bean |
| 123 | [Hivesticker shy brown bear] 1 Shy Brown Bear Sticker |
| 125 | 1 Atomic Treat |
| 130 | 1 Enzymes |
| 135 | [Bitterberry] 50 Bitterberries |
| 140 | 1 Glue |
| 145 | 5 Field Dice |
| 150 | 100 Tickets |
| 155 | 5 Micro-Converters |
| 160 | 3 Oils |
| 165 | 1 Enzymes |
| 170 | 5 Micro-Converters |
| 175 | 100 Gumdrops |
| 180 | [Bitterberry] 50 Bitterberries |
| 185 | 1 Oil |
| 190 | 1 Magic Bean |
| 195 | 1 Star Jelly |
| 200 | 1 Mythic Egg |
| 205 | 5 Field Dice |
| 210 | [Bitterberry] 50 Bitterberries |
| 215 | 5 Micro-Converters |
| 220 | 1 Magic Bean |
| 225 | 1 Atomic Treat |
| 230 | 3 Enzymes |
| 235 | 1 Glue |
| 240 | 100 Gumdrops |
| 245 | [Bitterberry] 50 Bitterberries |
| 250 | 250 Tickets |
| 255 | 3 Oils |
| 260 | [Box-O-Frogs] 5 Boxes-O-Frogs |
| 265 | 5 Field Dice |
| 270 | 5 Micro-Converters |
| 275 | 1 Gifted Gold Egg |
| 280 | 1 Magic Bean |
| 285 | 3 Oils |
| 290 | 100 Gumdrops |
| 295 | [Bitterberry] 50 Bitterberries |
| 300 | 1 Brown Cub |
| 305 | 3 Enzymes |
| 310 | 3 Glues |
| 315 | [Star Jelly] 3 Star Jellies |
| 320 | 5 Field Dice |
| 325 | 10 Micro-Converters |
| 330 | [Bitterberry] 75 Bitterberries |
| 333 | [Box-O-Frogs] 3 Boxes-O-Frogs |
| 335 | 150 Gumdrops |
| 340 | 1 Gold Egg |
| 345 | 3 Magic Beans |
| 350 | 250 Tickets |
| 355 | 5 Enzymes |
| 360 | 5 Oils |
| 365 | 5 Field Dice |
| 370 | [Bitterberry] 75 Bitterberries |
| 375 | 1 Atomic Treat |
| 380 | 5 Micro-Converters |
| 385 | 10 Micro-Converters |
| 390 | 1 Gold Egg |
| 395 | 5 Glues |
| 400 | 1 Mythic Egg |
| 405 | 50 Gumdrops |
| 410 | 10 Oils |
| 415 | 5 Field Dice |
| 420 | [Neonberry] 4 Neonberries |
| 425 | 1 Gifted Diamond Egg |
| 430 | 10 Micro-Converters |
| 435 | 10 Enzymes |
| 440 | 1 Gifted Silver Egg |
| 444 | [Box-O-Frogs] 4 Boxes-O-Frogs |
| 445 | 3 Magic Beans |
| 450 | 250 Tickets |
| 455 | 5 Magic Beans |
| 460 | 7 Field Dice |
| 465 | [Star Jelly] 5 Star Jellies |
| 470 | 5 Glues |
| 475 | [Box-O-Frogs] 5 Boxes-O-Frogs |
| 480 | 15 Oils |
| 485 | [Bitterberry] 75 Bitterberries |
| 490 | 15 Micro-Converters |
| 495 | 1 Gold Egg |
| 500 | 1 Star Treat |
| 505 | 15 Enzymes |
| 510 | 5 Glues |
| 515 | 8 Field Dice |
| 520 | 10 Tropical Drinks |
| 525 | 1 Diamond Egg |
| 530 | 25 Oils |
| 535 | 5 Magic Beans |
| 540 | [Bitterberry] 75 Bitterberries |
| 545 | 15 Micro-Converters |
| 550 | 250 Tickets |
| 555 | [Box-O-Frogs] 5 Boxes-O-Frogs |
| 560 | 200 Gumdrops |
| 565 | 25 Enzymes |
| 570 | 25 Oils |
| 575 | 7 Magic Beans |
| 580 | [Star Jelly] 10 Star Jellies |
| 585 | 15 Tropical Drinks |
| 590 | [Bitterberry] 100 Bitterberries |
| 595 | 3 Atomic Treats |
| 600 | 1 Mythic Egg |
| 650 | 250 Tickets |
| 700 | 1 Mythic Egg |
| 750 | 500 Tickets |
| 800 | 1 Mythic Egg |
| 1000 | 5 Star Treats |

## Dialogue

| Quest | Dialogue |
| --- | --- |
| First quest | Hey there bud! Ready to get started? The road to an awesome hive is paved by [Royal Jelly]! If you want to unlock Epic, Legendary, and even Mythic Bees, you'll need [Royal Jelly] for sure. I've got plenty to share, and not just [Royal Jelly]... After certain milestones, I'll give all sorts of cool rewards, including Gold, Diamond, and even Mythic [Eggs]! But those'll [sic] come way down the road. For now, let's keep it simple. Check out the quest I've put in your Quest Menu, and report back when you've collected all the pollen. / -During- / Looks like you haven't quite finished my quest yet. Check the quest menu, then collect all of the requested pollen. Come back when the meters are filled all the way up, and I'll give you your prize! / -Completion- / Great job bud! Here's some [Royal Jelly]. You've completed [# of Brown Bear quests] of my quests so far. Complete [#] more, and I'll give you [milestone reward]. And if you complete [#] more, I'll give you a [major milestone reward]! I haven't quite finished preparing the next quest for you. Come back to me in [time left], and we'll be ready to roll. |
| Repeatable Quests | Welcome back! You ready for a new quest? Complete it and I'll give you some [Royal Jelly] - and a [Ticket]! You've completed [# of Brown Bear quests] of my quests so far. And every new quest becomes a bit more challenging. Check your Quest Menu to see what's up next! / -During- / Looks like you haven't quite finished my quest yet. Check the quest menu, then collect all of the requested pollen. Come back when the meters are filled all the way up, and I'll give you your prize! / -Completion- / Great job bud! Here's some [Royal Jelly]. You've completed [# of Brown Bear quests] of my quests so far. Complete [#] more, and I'll give you [milestone reward]. And if you complete [#] more, I'll give you a [major milestone reward]! / Past Cooldown / Looks like it's been over an hour since I gave you your last quest. Talk to me again when you're ready for the next one. / Cooldown / I haven't quite finished preparing the next quest for you. Come back to me in [time left], and we'll be ready to roll. |
| Reaching Major Milestone | Completion / Great job bud! Here's some [Royal Jelly]. And, more importantly, a [milestone reward]! You've completed [# of Brown Bear quests] of my quests so far. Complete [#] more, and I'll give you [milestone reward]. And if you complete [#] more, I'll give you a [major milestone reward]! |
| Reaching Minor Milestone | Completion / Great job bud! Here's some [Royal Jelly]. And, as a bonus: [milestone reward]! You've completed [# of Brown Bear quests] of my quests so far. Complete [#] more, and I'll give you [milestone reward]. And if you complete [#] more, I'll give you a [major milestone reward]! |
| Cooldown | Remember, I can only give one quest once an hour. I need a bit more time to finish preparing your next reward. Check back with me in [time left], and we'll be ready to go! |
| Exclusive Beesmas Dialogue 2018 | What's up, bud? You are given a choice to give a present to Brown Bear or continue talking like normal. You choose to give him a present. Ah, of course! Time to exchange some Beemas gifts. Let me see what you got me this year... Whoa! A 1-year subscription to Bearmazon Prime! I'll get so much out of this, you have NO idea! Thanks buddy. Here's a little something I know you're gonna love as well. |
| Exclusive Beesmas Dialogue 2020 | Man, it's cold! You are given a choice to give a present to Brown Bear or continue talking like normal. You choose to give him a present. But not too cold for us to exchange gifts! SO what is it, huh? What'd you get ol' Brown Bear? Whoa! A 1-year subscription to Bearmazon Prime! I'll get so much out of this, you have NO idea! Thanks bud. Now look at what I got you, including the [Royal Jelly Ornament]! With this on the Beesmas Tree, you'll receive the following boosts: +25% Convert Rate; +25% Capacity in the Clover Field; and +20% Pollen from "Bomb" abilities! Happy Beesmas! |
| Exclusive Beesmas Dialogue 2021 | Man, it's cold! You are given a choice to give a present to Brown Bear or continue talking like normal. You choose to give him a present. But not too cold for us to exchange gifts! So what is it, huh? What'd you get ol' Brown Bear? Whoa! A 1 year subscription to Bearmazon Prime! I'll get so much out of this, you have NO idea! Thanks bud. Now look at what I got you, including the [Royal Jelly Ornament]! With that on the Beesmas Tree, you'll receive the following boosts: +25% Convert Rate; +25% Capacity in the Clover Field; And +20% Pollen from "Bomb" abilities! Happy Beesmas! |
| Exclusive Beesmas Dialogue 2022 | Man, it's cold! You are given a choice to give a present to Brown Bear or continue talking like normal. You choose to give him a present. Maybe your present will help warm me up! Can't wait to find out. ...(krumple krumple)... Whoa! A 25$ Ubear Eats gift card! I'm ordering some warm soup and hot cocoa right away. I hope they deliver to ROBLOX games... Thanks bud. Now check out what I got you, some [Royal Jelly], a [Glue]... And the [Royal Jelly Ornament]! With that on the Beesmas Tree, you'll receive the following boosts: +25% Convert Rate +25% Capacity in the Clover Field And +20% Pollen from "Bomb" abilities! Happy Beesmas! |
| Exclusive Beesmas Dialogue 2024 Summer | Man, it's REALLY cold this summer! You are given a choice to give a present to Brown Bear or continue talking like normal. You choose to give him a present. You got something in that [Present] that could warm me up? ...(krumple krumple)... Whoa! It's a 90 day membership to Beequinox, the bougiest bee-themed gym around! I think they've even got a steam room! That'll warm me up for sure. Is this you hinting that I need to work out more? Haha! Just playing. Thanks bud! Now check out what I got YOU: the [Royal Jelly Ornament]! With that on the Beesmas Tree, you'll receive the following boosts: +25% Convert Rate, +25% Capacity in the Clover Field And +20% Pollen from "Bomb" abilities! Happy Beesmas! |
| Exclusive Beesmas Dialogue 2024 Winter | Brrrr, it's cold! You are given a choice to give a present to Brown Bear or continue talking like normal. You choose to give him a present. But not too cold for us to exchange gifts! So what is it, huh? What'd you get ol' Brown Bear? ...(krumple krumple)... Whoa! A 12 month subscription to ChatGPBee! Not sure exactly how I'll use this, but I'll try it out! Maybe it can come up with quests to give you. Or maybe it can just keep me company. Thanks bud! Now look at what I got you, including the [Royal Jelly Ornament]! With that on the Beesmas Tree, you'll receive the following boosts: +25% Convert Rate +25% Capacity in the Clover Field And +20% Pollen from "Bomb" abilities! Happy Beesmas! |

## Beesmas Quest - Brown Bear's Stockings

**2026**

| Requirements | Rewards |
| --- | --- |
| Collect 1,000,000 Pollen from the Clover Field. / Collect 500 Ability Tokens. / Collect 250 Tokens from Sprouts. / Collect 25 Bitterberries. / Collect 5 Field Dice. / Collect 5 Micro-Converters. | 3,000,000 Honey / 10 Tickets / 1 Star Jelly / 1 Slot-Swapper / 1 Gingerbread Bear / Access to the Stockings |

| Quest | Dialogue |
| --- | --- |
| Brown Bear's Stockings | Hey there bud! Merry Beesmas! I've been working overtime to try to put together something special for you beekeepers... But I'm falling a bit behind, heh. See, those hooks are made for Stockings, and that's just what we'll do. Help me stuff those Stockings, and a [Star Jelly] I'll give to you. Here's what we'll need: Collect 1,000,000 pollen from the Clover Field... Collect 500 Ability Tokens... Collect 250 Tokens from Sprouts... Collect 25 [Bitterberries]... Collect 5 [Field Dice]... And collect 5 [Micro-Converters]! / - During - / N/A / - Completion - / That's all we need. Let's stuff those Stockings! ...(crump crump)... And now let's hang em up! Alright! Now that's a cozy fireplace! There's a little bit of everything in those Stockings. Now that they're up there, you can use them once every hour. You'll get 3 surprises each time, and you never know what they'll be! But 1 will almost always be a Beequip for your bees to enjoy. Thanks for the help bud! Happy Honeydays! |

**2025**

This piece of content goes bye bye.

The following content has been removed from the game. The contents below may be archival, but feel free to edit below.

| Requirements | Rewards |
| --- | --- |
| Collect 2,500,000 Pollen from the Clover Field. / Pop 10 Blooms in the Clover Field. / Complete 10 Rounds in the Retro Swarm Challenge. / Collect 250 Brick Tokens. / Collect 5 Field Dice / Defeat 25 Ladybugs / Defeat 25 Rhino Beetles | 5,000,000 Honey / 10 Tickets / 1 Star Jelly / 1 Smooth Dice / 25 Snowflakes / Access to the Stockings |

| Quest | Dialogue |
| --- | --- |
| Brown Bear's Stockings | Hey there bud! Merry Beesmas! You know, [Presents] are great and all, but there's something even better. Usually, they'd be hanging right on those hooks! That's right. I'm talking about stockings, stuffed full of goodies! But I've ran out of stuff to stuff them with. Hey... Could you help me gather more stuff? Just as a heads up, it won't be easy... To do this quest, you'll need to participate in the Retro Swarm Challenge. A minigame where you and your bees defend your hive from Zombies and Slimes! That means you'll need at least 10 bees! You can find the portal to the Retro Swarm Challenge beyond the 10 Bee Gate. Here's everything we'll need: Collect 2,500,00 Pollen from the Clover Field... Pop 10 Blooms in the Clover Field... Complete 10 Rounds in the Retro Swarm Challenge... Collect 250 [Brick] Tokens... Collect 5 [Field Dice]... And defeat 25 Ladybugs and Rhino Beetles! / - During - / N/A / - Completion - / That's all we need. Lets [sic] stuff these stockings right up! We're putting a little bit of everything in here... Alright! Those are some well-stuffed Stockings! Double-stuffed with Beesmas fluff! Now that there [sic] up there, you can use the Stockings once every hour. You'll get 3 suprises [sic] each time, and you never know what they'll be! But I can guarantee at least 1 will be a Beequip for your bees to enjoy. Once you obtain a [Beequip Case], that is. Thanks for the help bud! Happy Honeydays! |

**2024 (Winter)**

This piece of content goes bye bye.

The following content has been removed from the game. The contents below may be archival, but feel free to edit below.

| Requirements | Rewards |
| --- | --- |
| Collect 750,000 Red Pollen / Collect 250,000 Pollen from the Clover Field / Defeat 10 Ladybugs / Collect 50 Bomb Tokens / Collect 3 Field Dice / Collect 3 Stickers without Trading | 4,000,000 Honey / 5 Tickets / 1 Smooth Dice / 1 Hard Wax / 1 Gingerbread Bear |

| Quest | Dialogue |
| --- | --- |
| Brown Bear's Stockings | Hey there bud! Happy Honeydays! I’m trying to make things cozy around the Clover Field by setting up a fireplace. But there’s something missing… We need some Stockings to hang on those hooks! Will you help me stuff some up? Here’s what we’ll need: Collect 750,000 Red Pollen… Collect 250,000 Pollen from the Clover Field… Defeat 10 Ladybugs… Collect 50 Bomb Tokens… Collect 3 Field Dice… And collect 3 Stickers! You can find hidden Stickers stuck on walls around the map, and from many other sources. Check the Sticker Index in your Egg Menu for more information. / - During - / N/A / - Completion - / That's all we need. Let's stuff those Stockings! ...(crump crump)... Alright! Now that's a cozy fireplace! And now let's hang em up! There's a little bit of everything in those Stockings. Now that there [sic] up there, you can use them once every hour. You'll get 3 suprises [sic] each time, and you never know what they'll be! But 1 will almost always be a Beequip for your bees to enjoy. Thanks for the help bud! Happy Honeydays! |

**2024 (Summer)**

This piece of content goes bye bye.

The following content has been removed from the game. The contents below may be archival, but feel free to edit below.

| Requirements | Rewards |
| --- | --- |
| Collect 200,000 Pollen from the Clover Field. / Collect 200,000 Pollen with Rare Bees. / Defeat 10 Ladybugs. / Collect 50 Brick tokens. / Obtain 3 Field Dice to give to Brown Bear. / Obtain 1 Green Plus Sign Sticker to give to Brown Bear. | 1,000,000 Honey / 10x Tickets / 3x Royal Jelly / 3x Whirligigs / 1x Red Extract / 1x Blue Extract / 25x Snowflakes / Access to the Stockings |

| Quest | Dialogue |
| --- | --- |
| Brown Bear's Stockings | Hey there bud! Merry Beesmas! Or is it Summermas? Things are weird this year. Look at all this snow! Wouldn't it be great if we could warm up around a fire? That's why I've up this fireplace! But it's just not Beesmas without Stocking [sic] on the mantle... If you help me stuff some Stockings, I'll have some special rewards for you! It'll be fun! Sound like a deal? For this quest, you'll need to collect [Brick] tokens. Those can only be found through the portal near the Stump Field. HEY! You're paying attention, right? This is important, don't want you to get lost. The portal to the Retro Swarm Challenge is past the Stump Field, behind the Pineapple Patch in the 10 Bee Zone. Once you're in there, join a team and defeat some Brick Blooms! You'll also need to find me a specific Sticker. Look up the Sticker in the Sticker Index to see where it can be found. Lets [sic] stuff those Stockings and get that fireplace rolling! Good luck! / -During- / N/A / -Completion- / That's all we need. Let's stuff those Stockings! ...(crump crump)... And now let's hang em up! Alright! Now that's what I call a fireplace! There's a little bit of everything in those Stockings. Now that there [sic] up there, you can use them once every hour. You'll get 3 suprises [sic] each time, and you never know what they'll be! But I can guarantee at least 1 will be a Beequip for your bees to enjoy. Thanks for the help bud! Happy Honeydays! |

**2022**

This piece of content goes bye bye.

The following content has been removed from the game. The contents below may be archival, but feel free to edit below.

| Requirements | Rewards |
| --- | --- |
| Collect 8,000 Pollen from the Mushroom Field. / Collect 8,000 Pollen from the Blue Flower Field. / Collect 25 Tokens from Ladybugs. / Collect 25 Tokens from Rhino Beetles. / Use 1 Field Dice. / Use 1 Micro-Converter. | 30,000 Honey / 1× Royal Jelly / 1× Atomic Treat / 5× Whirligigs / 1× Gingerbread Bear |

| Quest | Dialogue |
| --- | --- |
| Brown Bear's Stockings | Hey there bud! Merry Beesmas! I've been working overtime to try to put together something special for you beekeepers... But I'm falling a bit behind, heh. See, those hooks are made for Stockings, and that's just what we'll do. Help me stuff those Stockings, and some [Royal Jelly] I'll give to you. Here's what we'll need: Collect 8,000 pollen from the Mushroom Field... Collect 8,000 pollen from the Blue Flower Field... Collect 25 Tokens from Ladybugs... Collect 25 Tokens from Rhino Beetles... Use 1 [Field Dice]... And use 1 [Micro-Converter]! / -During- / N/A / -Completion- / That's all we need. Lets just stuff em[sic] right up! We're putting a little bit of everything in these... Alright! Those are some well-stuffed Stockings! Double-stuffed with Beesmas fluff! Now that there up there, you can use the Stockings once every hour. You'll get 3 suprises[sic] each time, and you never know what they'll be! But I can guarantee at least 1 will be a Beequip for your bees to enjoy. Thanks for the help bud! Happy Honeydays! |

**2021**

This piece of content goes bye bye.

The following content has been removed from the game. The contents below may be archival, but feel free to edit below.

| Requirements | Rewards |
| --- | --- |
| Collect 10,000 Pollen from the Clover Field. / Collect 7,500 Red Pollen. / Collect 7,500 Blue Pollen. / Defeat 3 Ladybugs. / Defeat 3 Rhino Beetles. / Collect 25 Ability Tokens. | 30,000 Honey / 3x Tickets / 1x Royal Jelly / 1x Magic Bean / 3x Micro-Converters / 10x Snowflakes / Access to the Stockings |

| Quest | Dialogue |
| --- | --- |
| Brown Bear's Stockings | Hey there bud! Merry Beesmas! I've been working overtime to try to put something special together for you beekeepers... But I'm falling a bit behind, heh. See, those hooks are made for Stockings, and that's just what we'll do. Help me stuff those Stockings, and some [Royal Jelly] I'll give to you. Here's what we'll need: Collect 10,000 Pollen from the Blue Flower Field... Collect 10,000 Pollen from the Clover Field... Collect 7,500 Red pollen... Collect 7,500 Red pollen... Defeat 3 Ladybugs and 3 Rhino Beetles... And collect 25 Ability Tokens! [sic see note below] / -During- / N/A / -Completion- / That's all we need. Lets just stuff em right up! We're putting a little bit of everything in these... Alright! Those are some well-stuffed Stockings! Double-stuffed with Beesmas fluff! Now that there up there [sic], you can use the Stockings once every hour. You'll get 3 surprises each time, and you never know what they'll be! But I can guarantee at least 1 will be a Beequip for your bees to enjoy. Thanks for the help bud! Happy Honeydays! |

NOTE: Just like last year, the dialogue for Brown Bear does not match up with the requirements. The requirements are correct.

**2020**

This piece of content goes bye bye.

The following content has been removed from the game. The contents below may be archival, but feel free to edit below.

| Requirements | Rewards |
| --- | --- |
| Collect 10,000 Red Pollen / Collect 10,000 Pollen from the Dandelion Field / Collect 20 Tokens from Ladybugs / Collect 30 Ability Tokens | 25,000 Honey / 10x Snowflake / 3x Micro-Converter / 1x Royal Jelly / Access to the Stockings |

| Quest | Dialogue |
| --- | --- |
| Brown Bear's Stockings | Hey there bud! Happy Honeydays! I've been working overtime to try to put something special together for you beekeepers... But I'm falling a bit behind, heh. See, those hooks are made for Stockings, and that's just what we'll do. Help me stuff those Stockings, and some [Royal Jelly] I'll give to you. Here's what we'll need: Collect 10,000 Pollen from the Blue Flower Field... Collect 10,000 Pollen from the Mushroom Field... Collect 15 Tokens from Ladybugs and collect 30 Ability Tokens! [sic see note below] / -During- / N/A / -Completion- / That's all we need. Lets just stuff em right up! We're putting a little bit of everything in these... Alright! Those are some well-stuffed Stockings! Double-stuffed with Beesmas fluff! Now that there up there [sic], you can use the Stockings once every hour. You'll get 3 surprises each time, and you never know what they'll be! But I can guarantee at least 1 will be a Beequip for your bees to enjoy. Thanks for the help bud! Happy Honeydays! |

NOTE: The dialogue for Brown Bear does not match up with the requirements. The requirements are correct.

## Other Quests

**Bee Swarm Fall 2024 Quest**

This piece of content goes bye bye.

The following content has been removed from the game. The contents below may be archival, but feel free to edit below.

| Quest | Requirements | Rewards |  |
| --- | --- | --- | --- |
| ⌛Waiting With Sun Bear (3/6): And Brown Bear | Earn 3 Clover Badges. / Use 25 Royal Jellies / Collect 12,500,000 Pollen from the Clover Field. / Collect 5,000,000 Pollen with the Vacuum. / Collect 250 Tokens from Honeystorms. / Collect 10 Stingers. / Collect 5 Hard Waxes. / Collect 5 Red Extracts. / Collect 5 Blue Extracts. / Apply 10 Stacks of Clover Field Boost / Defeat 25 Rhino Beetles / Defeat 10 Giant Ants | 50,000,000 Honey / 20x Tickets / 5x Enzymes / 1x Red Balloon / 1x Star Jelly |  |

| Quest | Dialogue |
| --- | --- |
| ⌛Waiting With Sun Bear (3/6): And Brown Bear | Hey there bud! Mother Bear sent you, right? No need to explain. Sun Bear told me the whole spiel. Us bears are giving you quests to buy more time for the developer of this game. Well, let's get right into it! I'm not gonna ask questions. This quest out to keep you busy for a while! / -During- / N/A / -Completion- / Guess that quest was too easy! Either that, or Onett is just WAY slower than we thought. Nah. He's always been slow! He's been trying to open some lid up there for over 6 years. Everything lines up! Three more quests to go to earn that [Stranded Sun Bear Sticker]. I think Polar Bear's got the next one for you. |

**Egg Hunt (2020)**

This piece of content goes bye bye.

The following content has been removed from the game. The contents below may be archival, but feel free to edit below.

| Quest | Requirements | Rewards |
| --- | --- | --- |
| Commando Chick's Hideout | Cut the vines / Capture 1 Commando Chick | 1x Rage Bee Jelly (Upon receiving quest) / 5x Stinger (Upon receiving quest) / 10,000 honey / 5x Ticket / 1x Royal Jelly / 1x Field Dice / 25x Gumdrops |

| Quest | Dialogue |
| --- | --- |
| Commando Chick's Hideout | These Chicks🐣 are really getting out of hand... The longer we wait, the more dangerous they become! I saw one that look [sic] totally mad! It had glowing red eyes, and looked up to no good. Tried to catch it, but it was too fast. It ran away behind the vines near the Wealth Clock. We've got to catch it, but be careful. This is no ordinary Chick🐣... I think it could be armed and dangerous. Here, I'll give you a [Rage Bee Jelly] and some [Stingers] to help in the fight. / -During- / The strange Chick🐣 is hiding behind the vines near the Wealth Clock. You'll need to equip a certain tool to cut through... I think a pair of Clippers should do the trick. You can buy them for 2200 Honey in Noob Bear's Shop. / -Completion- / Phew, that looked intense! Thanks to you, that crazy Chick🐣 is back in a basket where it belongs. I think we just might be able to get this Chick🐣 infestation under control after all. Great job bud! Here's some rewards for your effort! |

**2019 Ornament Quest**

This piece of content goes bye bye.

The following content has been removed from the game. The contents below may be archival, but feel free to edit below.

| Quest | Requirements | Rewards |
| --- | --- | --- |
| Brown Bear's Ornament | Collect 25,000 Pollen from the Clover Field / Collect 50 Ability Tokens / Defeat 5 Ladybugs | 30,000 Honey / 5x Ticket / 1x Royal Jelly / Royal Jelly Ornament |

| Quest | Dialogue |
| --- | --- |
| Brown Bear's Ornament | Ho ho ho! Merry Beesmas bud! Can you believe another year has gone by already? They seem to be getting faster and faster. But the year's not complete until the Beesmas Tree is decorated! And I've got a royal idea for an [Ornament]... I'll start working on it while you finish these tasks: Collect 25,000 Pollen from the Clover Field... Collect 50 Ability Tokens... And defeat 5 Ladybugs! / -During- / N/A / -Completion- / That was fast! Ok then, let me just finish up. ...(Snip snip snip)... ...(Glue glue glue)... Oh... didn't quite turn out as I expected. But it'll work! It's a [Royal Jelly Ornament]! It represents the thousand of [Royal Jellies] I give out everyday! See, I even drew my face on it. With this on the Beesmas Tree, you'll receive the following boosts: +10% Capacity; x1.15 Pollen from "Bomb" Bee Abilities; And x1.25 Pollen from the Clover Field! Don't forget to keep an eye out for gift boxes hidden around the map. Once you've put enough [Ornaments] on the tree, they're yours to open! Good luck, and Happy Honeydays! |

**Egg Hunt (2019)**

This piece of content goes bye bye.

The following content has been removed from the game. The contents below may be archival, but feel free to edit below.

| Quest | Requirements | Rewards |
| --- | --- | --- |
| Egg Hunt: Brown Bear | Obtain 3 Plastic Eggs | 1,500 Honey / 1x Marshmallow Bee / 3x Micro-Converters / 1x Royal Jelly |

| Quest | Dialogue |
| --- | --- |
| Egg Hunt: Brown Bear | Hey there bud! You here for the Egg Hunt? Well then, let's get right into it! When it comes to Egg Hunts, I like to keep things traditional. I've gone ahead and hidden 3 [Plastic Eggs] around the map for you to hunt down! Snoop around and check all the nooks and crannys [sic]. Some of them are pretty sneaky. Return all 3 to me, and I'll give you a tasty [Marshmallow Bee]. You'll need 3 of those if you want to earn Bee Swarm's Egg Hunt Egg! Got it? Great! Happy hunting. / -During- / Having trouble? Here's a hint. All 3 of the [Plastic Eggs] are hidden right here in the starting zone! No need to search behind any of the bee gates. That should save you time. / -Completion- / Great work! I thought I had you with the one in the maze. I'll just take those [Plastic Eggs] and reuse them next year. And in return - here's one delicious [Marshmallow Bee]! But don't eat it!! You'll need to turn in 3 for the Egg Hunt Egg. |

## Old Repeatable Quests

This piece of content goes bye bye.

The following content has been removed from the game. The contents below may be archival, but feel free to edit below.

The quests required you to collect pollen from 1 field in a certain zone, with the pollen requirement changing depending on the number of bees in the player's hive, and the zone the field is in.

These quests had a 4-hour cooldown in between quests, as opposed to the current 1-hour cooldown.

| Number of bees (tier) | Pollen requirement | Pollen requirement | Pollen requirement | Rewards |
| --- | --- | --- | --- | --- |
| Number of bees (tier) | Sunflower Field, Dandelion Field, Clover Field, Mushroom Field, Blue Flower Field | Strawberry Field, Bamboo Field, Spider Field, Pineapple Patch | Pumpkin Patch, Cactus Field, Pine Tree Forest, Rose Field | Rewards |
| <5 Bees (tier 1) | 5,000 | N/A | N/A | 1 Royal Jelly / 1 Ticket |
| 5-14 Bees (tier 2) | 8,500 | 17,000 | N/A | 1 Royal Jelly / 1 Ticket / 10,000 Honey / 10 Treats (20% chance) |
| 15-24 Bees (tier 3) | 15,000 | 30,000 | 45,000 | 1 Royal Jelly / 1 Ticket / 20,000 Honey / 25 Treats (20% chance) / 1 Magic Bean (10% chance) |
| 25-29 Bees (tier 4) | 100,000 | 200,000 | 300,000 | 1 Royal Jelly / 2 Tickets / 50,000 Honey / 50 Treats (20% chance) / 1 Magic Bean (20% chance) |
| 30+ Bees (tier 5) | 250,000 | 500,000 | 750,000 | 1 Royal Jelly / 2 Tickets / 200,000 Honey / 100 Treats (20% chance) / 1 Magic Bean (20% chance) / 1 Star Jelly (2% chance) |

| Type | Dialogue |
| --- | --- |
| Initial (First Talk) | Hey there! I'm Brown Bear. You ever heard of [Royal Jelly]? It's a special food that changes a bee's type! Apply it to a bee's honeycomb cell, and it'll instantly transform! The great thing is the new type will always be Rare, Epic, or Legendary. Well, I happen to have a LOT of [Royal Jelly]. Don't ask me how I got it. And if you complete my quests I'll give you some. I'll only give you 1 quest every 4 hours, though. Come talk to me again whenever you're ready for a quest! |
| Quests | Welcome back! You ready for a new quest? Complete it and I'll give you a jar of [Royal Jelly] and a [Ticket]! Check your Quest menu to see your next task. / -During- / Looks like you haven't quite finished my quest. Check the quest menu, then collect pollen from the field I've written down. Come back when the meter is filled all the way up. / -Completion- / Great job bud! Here's a [Royal Jelly]! Apply it to a bee's honeycomb cell and the bee will transform into a new type. In 4 hours, I'll have another quest ready for you. / -Cooldown- / Remember, I'll only give you 1 quest every 4 hours. I need some time to prepare your next rewards! |

## Gallery

Brown Bear.

Brown Bear's perspective view.

Brown Bear's beta face.

The Top Brown Bear Helpers Leaderboard.

A newer version of the leaderboard.

A newer version of the leaderboard in 2025.

The Brown Cub skin.

The Shy Brown Bear Sticker.

## Trivia

- Before the 2020-04-19 Update, Brown Bear's quests only focused on a single Field and were scaled relative to the number of bees in the player's hive.
- Prior to the 2018-09-10 update, Brown Bear gave a "daily" quest every 16 hours. However, after the 2018-09-10 update, it changed to 4 hours. After the 2020-04-19 update, he gave a quest every hour.
- There is a [Royal Jelly] Royal Jellies token on a hill behind Brown Bear. The player can reach it by having high Jump Power or by using the Parachute or Glider and glide down to it from the top of the Blue HQ roof.
- He is one of the three permanent Bears that can be found in the Starter Zone, the others being Black Bear and Mother Bear.
- Brown Bear, Polar Bear, and Black Bear are the only three bears with infinite quests.
  - Brown Bear is typically the first bear to start giving endless quests for new players. He is also one of the six quest givers that give repeating quests.
- Brown Bear is the only bear that guarantees royal jelly and tickets for the completion of each quest.
- Brown Bear uses the Knight Animation Package, the same as Sun Bear.
- He, Black Bear, and Mother Bear were "Nice" in 2018, as stated by Bee Bear during the Beesmas 2018 Event.
- If the player gave Brown Bear a Present during the Beesmas 2018 Event, he would give a star jelly and Clover Field Boost x4.
- The Brown Cub rewarded for completing 300 of Brown Bear's quests is one of the six Cub Buddy skins.
  - Lipsisas was the first player to get a Brown Cub Buddy skin.
- The Beesmas 2020 present dialogue is a merge of Beesmas 2018 and 2019.
- Brown Bear is the only NPC that you can give presents to that could receive the same present twice.
- Brown Bear is the only infinite quest bear whose quests scale in difficulty.
- Excluding event quests, Black Bear & Brown Bear are the only bears that only require pollen to be collected.
- If someone somehow gets the Brown Cub Buddy from Brown Bear without owning a Cub Buddy first, they will need to obtain the Black Cub as it only acts as "equipment" for the Cub Buddy.
- Brown Bear is stated to have known Spirit Bear since he was a cub.
  - Brown Bear is also stated by Spirit Bear to be very reserved - meaning he does not let on much to others.
- Brown Bear is one of the 3 Bears along with Robo Bear and Bee Bear to give out a cub buddy
- Brown Bear visited the Wind Shrine as revealed by Spirit Bear. It is unknown what he was doing, but he was not donating.
- Brown Bear is stated by Black Bear to spend most of his time near the Clover Field. Coincidentally, the same field that is above King Beetle’s Lair. Black Bear also states that it could have something to do with his Royal Jelly stockpile.
