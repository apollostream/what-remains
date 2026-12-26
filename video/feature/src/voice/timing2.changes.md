# Narration recast, conversational delivery: what moved against `timing.json`

Every line starts where it started. Every separately cued piece (N0207, N0904, N1101, N1201) starts where it started.
The wording changed (`script/narration.changes.md`) and a line is now one call, so the narrator sets the gaps between
sentences. **The sentence numbering inside a line is new**: sentences were joined, and `N0205_4`, for example, no longer exists.
The first table maps every sentence id of the first recording to the film time at which its words are now said: move an event
cued to that sentence by **moves by**. Times inside a call come from a recogniser's word timestamps, good to about 0.1 s
(the old word times are from `src/edit/voice.words.json`); call starts and ends are exact.
129 old sentences; 129 found in the new wording; they move by -4.08 to +0.80 s (median +0.00 s).


## Old sentence ids: where their words are now

A dash means none of the old sentence's words survive at that place; use the line's new sentences below.

| old id | old words | sentence began | first surviving word | that word was at | is now at | moves by (s) |
|---|---|---|---|---|---|---|
| N0101_1 | You have found the car. | 8.000 | You've | 8.000 | 8.000 | +0.000 |
| N0102_1 | Look at it. | 16.000 | Look | 16.000 | 16.000 | +0.000 |
| N0201_1 | You have already decided. | 23.500 | You've | 23.500 | 23.500 | +0.000 |
| N0201_2 | You only came to make sure. | 26.065 | You | 26.065 | 24.720 | -1.345 |
| N0202_1 | It is clean. | 29.500 | It's | 29.500 | 29.500 | +0.000 |
| N0202_2 | The miles are low. | 31.655 | the | 31.655 | 30.160 | -1.495 |
| N0202_3 | The seller is friendly. | 34.340 | the | 34.340 | 31.560 | -2.780 |
| N0203_1 | It is priced fifteen percent under the others. | 37.025 | it's | 37.025 | 37.125 | +0.100 |
| N0203_2 | You are in luck. | 40.945 | you're | 40.945 | 39.685 | -1.260 |
| N0204_1 | There is a folder. | 44.500 | There's | 44.500 | 44.500 | +0.000 |
| N0204_2 | Every service, every receipt, in order. | 46.850 | every | 46.850 | 45.900 | -0.950 |
| N0204_3 | Somebody cared for this car. | 50.810 | Somebody | 50.810 | 48.820 | -1.990 |
| N0205_1 | You ask to take it to your own mechanic. | 53.370 | You | 53.370 | 53.370 | +0.000 |
| N0205_2 | The seller would rather you did not. | 56.890 | The | 56.890 | 56.230 | -0.660 |
| N0205_3 | It is said kindly. | 59.680 | it | 59.680 | 58.790 | -0.890 |
| N0205_4 | It is a small thing. | 62.075 | it's | 62.075 | 59.810 | -2.265 |
| N0206_1 | So you take the keys. | 65.000 | So | 65.000 | 65.000 | +0.000 |
| N0207_1 | You drive it home. | 68.800 | You | 68.800 | 68.800 | +0.000 |
| N0207_2 | You park it outside your door. | 70.900 | You | 70.900 | 70.900 | +0.000 |
| N0207_3 | You drive it to work in the rain. | 73.695 | You | 73.695 | 73.695 | +0.000 |
| N0207_4 | You keep it for years. | 77.500 | you | 77.500 | 77.760 | +0.260 |
| N0208_1 | It feels like a good car. | 82.500 | It | 82.500 | 82.500 | +0.000 |
| N0301_1 | That is how the day felt. | 94.500 | That's | 94.500 | 94.500 | +0.000 |
| N0301_2 | In that telling there is only one car. | 97.505 | in | 97.505 | 96.120 | -1.385 |
| N0302_1 | Would you have bought it? | 101.205 | Would | 101.205 | 101.205 | +0.000 |
| N0302_2 | Keep your answer. | 103.535 | Keep | 103.535 | 103.275 | -0.260 |
| N0303_1 | Now go back to the curb. | 111.000 | Now | 111.000 | 111.000 | +0.000 |
| N0401_1 | From here this car is one of a hundred you cannot tell apart. | 120.000 | From | 120.000 | 120.000 | +0.000 |
| N0401_2 | The same paint. | 124.670 | the | 124.670 | 123.620 | -1.050 |
| N0401_3 | The same miles. | 126.505 | the | 126.505 | 124.600 | -1.905 |
| N0401_4 | The same friendly seller. | 128.635 | the | 128.635 | 125.780 | -2.855 |
| N0402_1 | Fifty-five are sound cars at a fair price. | 131.320 | Fifty-five | 131.320 | 131.320 | +0.000 |
| N0402_2 | The rest have something wrong. | 135.700 | the | 135.700 | 134.860 | -0.840 |
| N0402_3 | You are at one of these curbs, and you do not know which. | 138.595 | You're | 138.595 | 136.920 | -1.675 |
| N0403_1 | Before anything happens, decide how sure you must be. | 142.670 | Before | 142.670 | 142.670 | +0.000 |
| N0403_2 | Eighty-five in a hundred, to buy or to leave. | 147.415 | eighty-five | 147.415 | 146.490 | -0.925 |
| N0404_1 | There is one rule. | 151.625 | There's | 151.625 | 151.625 | +0.000 |
| N0404_2 | Do not ask what it means. | 154.095 | Don't | 154.095 | 153.125 | -0.970 |
| N0404_3 | Ask at how many curbs it would happen. | 157.160 | Ask | 157.160 | 154.845 | -2.315 |
| N0501_1 | First, the price. | 160.840 | First | 160.840 | 160.840 | +0.000 |
| N0502_1 | A sound car is seldom priced like that. | 164.500 | a | 164.500 | 165.300 | +0.800 |
| N0502_2 | One in five. | 168.180 | One | 168.180 | 167.460 | -0.720 |
| N0502_3 | With something wrong, more than half. | 170.425 | with | 170.425 | 168.620 | -1.805 |
| N0503_1 | Sixty-three go dark. | 181.500 | sixty-three | 181.500 | 181.860 | +0.360 |
| N0503_2 | You are not at any of those. | 184.155 | you're | 184.155 | 183.300 | -0.855 |
| N0503_3 | Thirty-seven remain. | 186.895 | Thirty-seven | 186.895 | 185.220 | -1.675 |
| N0503_4 | Eleven of them are sound. | 189.600 | eleven | 189.600 | 186.660 | -2.940 |
| N0504_1 | You called it luck. | 192.790 | You | 192.790 | 192.790 | +0.000 |
| N0504_2 | Luck is eleven of these curbs. | 194.930 | luck | 194.930 | 193.890 | -1.040 |
| N0504_3 | The other twenty-six have this price too. | 198.330 | The | 198.330 | 196.590 | -1.740 |
| N0601_1 | One lamp is not quite out. | 203.610 | One | 203.610 | 203.610 | +0.000 |
| N0602_1 | So step back, until each lamp is a hundred lights. | 207.000 | So | 207.000 | 207.000 | +0.000 |
| N0602_2 | Ten thousand. | 211.595 | ten | 211.595 | 210.360 | -1.235 |
| N0602_3 | Let them run downhill, and find their level. | 213.490 | let | 213.490 | 212.240 | -1.250 |
| N0603_1 | You know more than you did, and you are less sure. | 226.510 | You | 226.510 | 226.510 | +0.000 |
| N0701_1 | Now the folder. | 230.500 | Now | 230.500 | 230.500 | +0.000 |
| N0702_1 | You wanted this. | 233.000 | You | 233.000 | 233.000 | +0.000 |
| N0702_2 | Notice that you wanted it, and ask anyway. | 234.945 | Notice | 234.945 | 235.020 | +0.075 |
| N0702_3 | At how many curbs is there a folder like this one? | 239.045 | at | 239.045 | 236.880 | -2.165 |
| N0703_1 | Here the first telling was right. | 244.000 | here | 244.000 | 244.120 | +0.120 |
| N0703_2 | Seven sound cars in ten have a folder like this. | 247.070 | Seven | 247.070 | 246.520 | -0.550 |
| N0703_3 | Of the others, about one in three. | 251.550 | of | 251.550 | 249.740 | -1.810 |
| N0704_1 | A clue can only put lights out. | 260.500 | A | 260.500 | 260.500 | +0.000 |
| N0704_2 | Even the sound cars lose some. | 263.555 | even | 263.555 | 262.940 | -0.615 |
| N0705_1 | But the others lose more. | 267.000 | But | 267.000 | 267.000 | +0.000 |
| N0705_2 | And belief is not a count. | 269.770 | and | 269.770 | 268.220 | -1.550 |
| N0705_3 | It is a share. | 272.755 | It | 272.755 | 271.180 | -1.575 |
| N0706_1 | Thirty in a hundred becomes forty-six. | 286.500 | Thirty | 286.500 | 286.500 | +0.000 |
| N0707_1 | Forty-six is not enough to buy. | 291.755 | Forty-six | 291.755 | 291.755 | +0.000 |
| N0707_2 | It is not enough to leave. | 295.300 | it | 295.300 | 293.935 | -1.365 |
| N0707_3 | It is an uncomfortable place to stand, and you stand there. | 297.995 | It's | 297.995 | 295.675 | -2.320 |
| N0801_1 | Then the small thing. | 305.500 | Then | 305.500 | 305.500 | +0.000 |
| N0802_1 | You ask to take it to your own mechanic. | 308.005 | You | 308.005 | 308.005 | +0.000 |
| N0802_2 | The seller would rather you did not. | 311.725 | The | 311.725 | 310.925 | -0.800 |
| N0803_1 | Be fair. | 317.000 | Be | 317.000 | 317.000 | +0.000 |
| N0803_2 | The seller of a sound car can say that. | 318.875 | the | 318.875 | 317.408 | -1.467 |
| N0803_3 | Eight in a hundred do. | 322.390 | Eight | 322.390 | 319.446 | -2.944 |
| N0803_4 | With something wrong, about half. | 325.155 | with | 325.155 | 321.077 | -4.078 |
| N0804_1 | The seller is still friendly. | 341.500 | The | 341.500 | 341.500 | +0.000 |
| N0804_2 | The folder is still full. | 344.470 | the | 344.470 | 343.280 | -1.190 |
| N0805_1 | Forty-six falls to eleven. | 347.770 | forty-six | 347.770 | 347.910 | +0.140 |
| N0806_1 | It was the shortest moment of the day. | 351.655 | It | 351.655 | 351.655 | +0.000 |
| N0806_2 | It moved you further than anything else. | 355.010 | it | 355.010 | 353.975 | -1.035 |
| N0901_1 | Almost all of it is dark now. | 358.500 | Almost | 358.500 | 358.500 | +0.000 |
| N0901_2 | The dark is not a warning. | 361.705 | the | 361.705 | 360.880 | -0.825 |
| N0901_3 | It is only what did not happen. | 364.595 | it's | 364.595 | 362.380 | -2.215 |
| N0902_1 | Let your eyes adjust. | 369.500 | Let | 369.500 | 369.500 | +0.000 |
| N0902_2 | What is left is all there is. | 372.505 | what's | 372.505 | 371.300 | -1.205 |
| N0903_1 | You still cannot say what is wrong. | 393.000 | You | 393.000 | 393.000 | +0.000 |
| N0903_2 | A known fault stands at forty-six, where the sound car stood. | 396.280 | A | 396.280 | 394.620 | -1.660 |
| N0903_3 | It was not enough to buy. | 401.485 | wasn't (word 2 of the old sentence) | 401.680 | 399.680 | -2.000 |
| N0903_4 | It is not enough to name the fault. | 404.025 | it | 404.025 | 401.040 | -2.985 |
| N0904_1 | So ask each one what you would do. | 408.500 | So | 408.500 | 408.500 | +0.000 |
| N0904_2 | A known fault. | 411.870 | A | 411.870 | 411.870 | +0.000 |
| N0904_3 | Walk away. | 413.675 | Walk | 413.675 | 413.675 | +0.000 |
| N0904_4 | Covered damage. | 415.355 | damage (word 2 of the old sentence) | 415.740 | 415.715 | -0.025 |
| N0904_5 | Walk away. | 417.040 | Walk | 417.040 | 417.040 | +0.000 |
| N0904_6 | Something else. | 418.720 | Something | 418.720 | 418.720 | +0.000 |
| N0904_7 | Walk away. | 420.245 | Walk | 420.245 | 420.245 | +0.000 |
| N0905_1 | Three problems. | 423.500 | Three | 423.500 | 423.500 | +0.000 |
| N0905_2 | One act. | 425.520 | one | 425.520 | 424.520 | -1.000 |
| N0905_3 | Eighty-nine in a hundred. | 427.360 | eighty-nine | 427.360 | 426.260 | -1.100 |
| N0906_1 | You do not know what is wrong with this car. | 430.935 | You | 430.935 | 430.935 | +0.000 |
| N0906_2 | You know what to do about it. | 435.315 | you | 435.315 | 433.235 | -2.080 |
| N1001_1 | So you hold out the keys. | 445.000 | So | 445.000 | 445.000 | +0.000 |
| N1002_1 | You kept an answer. | 452.500 | You | 452.500 | 452.500 | +0.000 |
| N1002_2 | This is what leaving costs. | 454.970 | This | 454.970 | 453.940 | -1.030 |
| N1003_1 | Here are a hundred afternoons that went exactly like this one. | 458.500 | Here | 458.500 | 458.500 | +0.000 |
| N1003_2 | In eleven of them, the car is good, and stays good. | 463.615 | In | 463.615 | 462.360 | -1.255 |
| N1004_1 | You were right to walk. | 486.500 | You | 486.500 | 486.500 | +0.000 |
| N1004_2 | You may have walked away from a good car. | 488.895 | you | 488.895 | 488.000 | -0.895 |
| N1004_3 | Both are true. | 492.365 | Both | 492.365 | 490.850 | -1.515 |
| N1005_1 | You will not find out which afternoon this was. | 498.000 | You'll | 498.000 | 498.000 | +0.000 |
| N1101_1 | A detective in a story once said: | 505.000 | A | 505.000 | 505.000 | +0.000 |
| N1101_2 | when you have eliminated the impossible, | 508.400 | when | 508.400 | 508.400 | +0.000 |
| N1101_3 | whatever remains, | 511.800 | whatever | 511.800 | 511.800 | +0.000 |
| N1101_4 | however improbable, | 514.100 | however | 514.100 | 514.100 | +0.000 |
| N1101_5 | must be the truth. | 516.420 | must | 516.420 | 516.420 | +0.000 |
| N1102_1 | None of the four was ever ruled out. | 519.500 | none | 519.500 | 519.620 | +0.120 |
| N1102_2 | Each lost lights, and none lost them all. | 522.950 | Each | 522.950 | 522.060 | -0.890 |
| N1102_3 | What remains is not the truth. | 526.725 | what | 526.725 | 524.860 | -1.865 |
| N1102_4 | It is enough to act on. | 529.835 | It's | 529.835 | 526.760 | -3.075 |
| N1103_1 | You came to make sure. | 539.000 | You | 539.000 | 539.000 | +0.000 |
| N1103_2 | You leave knowing how sure you are. | 541.530 | You | 541.530 | 539.900 | -1.630 |
| N1104_1 | About one time in nine, it is the car you wanted. | 551.000 | About | 551.000 | 551.000 | +0.000 |
| N1201_1 | It does not care what the question is. | 580.000 | It | 580.000 | 580.000 | +0.000 |
| N1201_2 | A message from your bank. | 583.500 | A | 583.500 | 583.500 | +0.000 |
| N1201_3 | A test result. | 586.000 | A | 586.000 | 586.000 | +0.000 |
| N1201_4 | A friend who has gone quiet. | 593.500 | A | 593.500 | 593.500 | +0.000 |

## New sentences

| id | call | words | start | end |
|---|---|---|---|---|
| N0101_1 | N0101_c1 | You've found the car. | 8.000 | 9.445 |
| N0102_1 | N0102_c1 | Look at it. | 16.000 | 16.965 |
| N0201_1 | N0201_c1 | You've already decided. | 23.500 | 24.850 |
| N0201_2 | N0201_c1 | You only came to make sure. | 25.190 | 26.735 |
| N0202_1 | N0202_c1 | It's clean, the miles are low, and the seller's friendly. | 29.500 | 32.655 |
| N0203_1 | N0203_c1 | And it's priced fifteen percent under the others, so you're in luck. | 37.025 | 40.540 |
| N0204_1 | N0204_c1 | There's even a folder, with every service and every receipt in order. | 44.500 | 48.260 |
| N0204_2 | N0204_c1 | Somebody cared for this car. | 48.720 | 50.305 |
| N0205_1 | N0205_c1 | You ask if you can take it to your own mechanic. | 53.370 | 55.880 |
| N0205_2 | N0205_c1 | The seller would rather you didn't. | 56.310 | 57.850 |
| N0205_3 | N0205_c1 | But they say it kindly, and it's a small thing. | 58.280 | 60.930 |
| N0206_1 | N0206_c1 | So you take the keys. | 65.000 | 66.530 |
| N0207_1 | N0207_c1 | You drive home. | 68.800 | 70.195 |
| N0207_2 | N0207_c2 | You park it outside your door. | 70.900 | 72.875 |
| N0207_3 | N0207_c3 | You drive it to work in the rain. | 73.695 | 75.765 |
| N0207_4 | N0207_c4 | And you keep it for years. | 77.500 | 79.245 |
| N0208_1 | N0208_c1 | It feels like a good car. | 82.500 | 84.410 |
| N0301_1 | N0301_c1 | That's how the day felt. | 94.500 | 95.680 |
| N0301_2 | N0301_c1 | But in that telling there's only one car. | 96.060 | 98.280 |
| N0302_1 | N0302_c1 | Would you have bought it? | 101.205 | 102.575 |
| N0302_2 | N0302_c2 | Keep your answer. | 103.275 | 104.645 |
| N0303_1 | N0303_c1 | Now go back to the curb. | 111.000 | 112.765 |
| N0401_1 | N0401_c1 | From here, this car is one of a hundred you can't tell apart: the same paint, the same miles, the same friendly seller. | 120.000 | 127.160 |
| N0402_1 | N0402_c1 | Fifty-five of them are sound cars at a fair price, and the rest have something wrong. | 131.320 | 136.370 |
| N0402_2 | N0402_c1 | You're at one of these curbs, and you don't know which. | 136.930 | 139.335 |
| N0403_1 | N0403_c1 | Before anything happens, decide how sure you need to be. | 142.670 | 145.760 |
| N0403_2 | N0403_c1 | Say eighty-five out of a hundred, to buy or to leave. | 146.290 | 149.505 |
| N0404_1 | N0404_c1 | There's just one rule. | 151.625 | 152.815 |
| N0404_2 | N0404_c1 | Don't ask what it means. | 153.115 | 154.325 |
| N0404_3 | N0404_c1 | Ask at how many curbs it would happen. | 154.755 | 156.685 |
| N0501_1 | N0501_c1 | First, the price. | 160.840 | 162.175 |
| N0502_1 | N0502_c1 | How often is a sound car priced like that? | 164.500 | 166.870 |
| N0502_2 | N0502_c1 | One in five. | 167.310 | 168.210 |
| N0502_3 | N0502_c1 | But with something wrong, it's more than half. | 168.470 | 170.715 |
| N0503_1 | N0503_c1 | So sixty-three go dark, and you're not at any of those. | 181.500 | 184.610 |
| N0503_2 | N0503_c1 | Thirty-seven are left, and eleven of them are sound. | 185.120 | 188.020 |
| N0504_1 | N0504_c1 | You called it luck, but luck is only eleven of these curbs. | 192.790 | 196.060 |
| N0504_2 | N0504_c1 | The other twenty-six have this price too. | 196.560 | 198.745 |
| N0601_1 | N0601_c1 | One lamp isn't quite out. | 203.610 | 205.400 |
| N0602_1 | N0602_c1 | So step back, until each lamp is a hundred lights, ten thousand in all. | 207.000 | 211.490 |
| N0602_2 | N0602_c1 | Then let them run downhill and find their level. | 212.070 | 214.470 |
| N0603_1 | N0603_c1 | You know more than you did, and you're less sure. | 226.510 | 228.940 |
| N0701_1 | N0701_c1 | Now the folder. | 230.500 | 231.920 |
| N0702_1 | N0702_c1 | You wanted this to be true. | 233.000 | 234.410 |
| N0702_2 | N0702_c1 | Notice that, and ask anyway: at how many curbs is there a folder like this one? | 234.860 | 239.675 |
| N0703_1 | N0703_c1 | And here the first telling was right. | 244.000 | 245.770 |
| N0703_2 | N0703_c1 | Seven sound cars in ten have a folder like this, and of the others, only about one in three. | 246.340 | 252.295 |
| N0704_1 | N0704_c1 | A clue can only ever put lights out, so even the sound cars lose some. | 260.500 | 264.730 |
| N0705_1 | N0705_c1 | But the others lose more, and what you believe doesn't go by the count. | 267.000 | 270.730 |
| N0705_2 | N0705_c1 | It goes by the share. | 271.210 | 272.470 |
| N0706_1 | N0706_c1 | Thirty out of a hundred becomes forty-six. | 286.500 | 289.120 |
| N0707_1 | N0707_c1 | Forty-six isn't enough to buy, and it isn't enough to leave. | 291.755 | 295.165 |
| N0707_2 | N0707_c1 | It's an uncomfortable place to stand, and you stand there. | 295.675 | 298.515 |
| N0801_1 | N0801_c1 | Then the small thing. | 305.500 | 307.035 |
| N0802_1 | N0802_c1 | You ask if you can take it to your own mechanic. | 308.005 | 310.555 |
| N0802_2 | N0802_c1 | The seller would rather you didn't. | 310.985 | 312.570 |
| N0803_1 | N0803_c1 | Be fair: the seller of a sound car can say that. | 317.000 | 319.700 |
| N0803_2 | N0803_c1 | Eight out of a hundred do, but with something wrong it's about half. | 320.300 | 323.115 |
| N0804_1 | N0804_c1 | The seller is still friendly, and the folder is still full. | 341.500 | 344.765 |
| N0805_1 | N0805_c1 | But forty-six falls to eleven. | 347.770 | 349.880 |
| N0806_1 | N0806_c1 | It was the shortest moment of the day, and it moved you further than anything else. | 351.655 | 356.055 |
| N0901_1 | N0901_c1 | Almost all of it is dark now. | 358.500 | 360.350 |
| N0901_2 | N0901_c1 | But the dark isn't a warning, it's just what didn't happen. | 360.750 | 363.665 |
| N0902_1 | N0902_c1 | Let your eyes adjust, because what's left is all there is. | 369.500 | 372.955 |
| N0903_1 | N0903_c1 | You still can't say what's wrong. | 393.000 | 394.720 |
| N0903_2 | N0903_c1 | A known fault is at forty-six, right where the sound car stood. | 395.220 | 399.060 |
| N0903_3 | N0903_c1 | That wasn't enough to buy, and it isn't enough to name the fault. | 399.560 | 402.695 |
| N0904_1 | N0904_c1 | So ask each one: what would you do? | 408.500 | 410.960 |
| N0904_2 | N0904_c2 | A known fault. | 411.870 | 413.205 |
| N0904_3 | N0904_c3 | Walk away. | 413.675 | 414.945 |
| N0904_4 | N0904_c4 | Hidden damage. | 415.355 | 416.595 |
| N0904_5 | N0904_c5 | Walk away. | 417.040 | 418.310 |
| N0904_6 | N0904_c6 | Something else. | 418.720 | 419.725 |
| N0904_7 | N0904_c7 | Walk away. | 420.245 | 421.515 |
| N0905_1 | N0905_c1 | Three problems, but one thing to do. | 423.500 | 425.570 |
| N0905_2 | N0905_c1 | That's eighty-nine out of a hundred. | 425.990 | 427.745 |
| N0906_1 | N0906_c1 | You don't know what's wrong with this car. | 430.935 | 432.775 |
| N0906_2 | N0906_c1 | But you know what to do about it. | 433.155 | 434.665 |
| N1001_1 | N1001_c1 | So you hold out the keys. | 445.000 | 446.680 |
| N1002_1 | N1002_c1 | You kept an answer. | 452.500 | 453.600 |
| N1002_2 | N1002_c1 | This is what leaving costs. | 453.870 | 455.575 |
| N1003_1 | N1003_c1 | Here are a hundred afternoons that went exactly like this one. | 458.500 | 461.860 |
| N1003_2 | N1003_c1 | In eleven of them, the car is good, and stays good. | 462.410 | 465.390 |
| N1004_1 | N1004_c1 | You were right to walk, and you may have walked away from a good car. | 486.500 | 490.050 |
| N1004_2 | N1004_c2 | Both are true. | 490.850 | 492.275 |
| N1005_1 | N1005_c1 | You'll never find out which afternoon this was. | 498.000 | 500.535 |
| N1101_1 | N1101_c1 | A detective in a story once said: | 505.000 | 507.220 |
| N1101_2 | N1101_c2 | when you have eliminated the impossible, | 508.400 | 510.755 |
| N1101_3 | N1101_c3 | whatever remains, | 511.800 | 513.330 |
| N1101_4 | N1101_c4 | however improbable, | 514.100 | 515.705 |
| N1101_5 | N1101_c5 | must be the truth. | 516.420 | 517.825 |
| N1102_1 | N1102_c1 | But none of the four was ever ruled out. | 519.500 | 521.620 |
| N1102_2 | N1102_c1 | Each lost lights, and none lost them all. | 522.070 | 524.340 |
| N1102_3 | N1102_c1 | So what remains isn't the truth. | 524.570 | 526.480 |
| N1102_4 | N1102_c1 | It's enough to act on. | 526.770 | 528.085 |
| N1103_1 | N1103_c1 | You came to make sure. | 539.000 | 540.010 |
| N1103_2 | N1103_c1 | You leave knowing how sure you are. | 540.340 | 542.130 |
| N1104_1 | N1104_c1 | About one time in nine, it's the car you hoped for. | 551.000 | 554.230 |
| N1201_1 | N1201_c1 | It doesn't care what the question is. | 580.000 | 582.060 |
| N1201_2 | N1201_c2 | A message from your bank. | 583.500 | 585.125 |
| N1201_3 | N1201_c3 | A test result. | 586.000 | 587.370 |
| N1201_4 | N1201_c4 | A friend who has gone quiet. | 593.500 | 595.420 |

## Line ends

| line | start | end was | end now | silence after, was | silence after, now |
|---|---|---|---|---|---|
| N0101 | 8.000 | 9.495 | 9.445 | 6.505 | 6.555 |
| N0102 | 16.000 | 16.990 | 16.965 | 6.510 | 6.535 |
| N0201 | 23.500 | 28.015 | 26.735 | 1.485 | 2.765 |
| N0202 | 29.500 | 36.225 | 32.655 | 0.800 | 4.370 |
| N0203 | 37.025 | 42.320 | 40.540 | 2.180 | 3.960 |
| N0204 | 44.500 | 52.770 | 50.305 | 0.600 | 3.065 |
| N0205 | 53.370 | 63.830 | 60.930 | 1.170 | 4.070 |
| N0206 | 65.000 | 66.580 | 66.530 | 2.220 | 2.270 |
| N0207 | 68.800 | 79.320 | 79.245 | 3.180 | 3.255 |
| N0208 | 82.500 | 84.620 | 84.410 | 9.880 | 10.090 |
| N0301 | 94.500 | 100.505 | 98.280 | 0.700 | 2.925 |
| N0302 | 101.205 | 105.035 | 104.645 | 5.965 | 6.355 |
| N0303 | 111.000 | 112.880 | 112.765 | 7.120 | 7.235 |
| N0401 | 120.000 | 130.620 | 127.160 | 0.700 | 4.160 |
| N0402 | 131.320 | 141.970 | 139.335 | 0.700 | 3.335 |
| N0403 | 142.670 | 150.825 | 149.505 | 0.800 | 2.120 |
| N0404 | 151.625 | 159.840 | 156.685 | 1.000 | 4.155 |
| N0501 | 160.840 | 162.150 | 162.175 | 2.350 | 2.325 |
| N0502 | 164.500 | 173.070 | 170.715 | 8.430 | 10.785 |
| N0503 | 181.500 | 191.790 | 188.020 | 1.000 | 4.770 |
| N0504 | 192.790 | 201.610 | 198.745 | 2.000 | 4.865 |
| N0601 | 203.610 | 205.595 | 205.400 | 1.405 | 1.600 |
| N0602 | 207.000 | 216.510 | 214.470 | 10.000 | 12.040 |
| N0603 | 226.510 | 229.565 | 228.940 | 0.935 | 1.560 |
| N0701 | 230.500 | 231.965 | 231.920 | 1.035 | 1.080 |
| N0702 | 233.000 | 242.605 | 239.675 | 1.395 | 4.325 |
| N0703 | 244.000 | 253.960 | 252.295 | 6.540 | 8.205 |
| N0704 | 260.500 | 265.900 | 264.730 | 1.100 | 2.270 |
| N0705 | 267.000 | 274.270 | 272.470 | 12.230 | 14.030 |
| N0706 | 286.500 | 289.755 | 289.120 | 2.000 | 2.635 |
| N0707 | 291.755 | 302.295 | 298.515 | 3.205 | 6.985 |
| N0801 | 305.500 | 307.205 | 307.035 | 0.800 | 0.970 |
| N0802 | 308.005 | 313.915 | 312.570 | 3.085 | 4.430 |
| N0803 | 317.000 | 327.655 | 323.115 | 13.845 | 18.385 |
| N0804 | 341.500 | 346.570 | 344.765 | 1.200 | 3.005 |
| N0805 | 347.770 | 350.155 | 349.880 | 1.500 | 1.775 |
| N0806 | 351.655 | 357.495 | 356.055 | 1.005 | 2.445 |
| N0901 | 358.500 | 366.825 | 363.665 | 2.675 | 5.835 |
| N0902 | 369.500 | 374.790 | 372.955 | 18.210 | 20.045 |
| N0903 | 393.000 | 406.230 | 402.695 | 2.270 | 5.805 |
| N0904 | 408.500 | 421.475 | 421.515 | 2.025 | 1.985 |
| N0905 | 423.500 | 429.435 | 427.745 | 1.500 | 3.190 |
| N0906 | 430.935 | 437.295 | 434.665 | 7.705 | 10.335 |
| N1001 | 445.000 | 446.795 | 446.680 | 5.705 | 5.820 |
| N1002 | 452.500 | 457.030 | 455.575 | 1.470 | 2.925 |
| N1003 | 458.500 | 467.210 | 465.390 | 19.290 | 21.110 |
| N1004 | 486.500 | 493.815 | 492.275 | 4.185 | 5.725 |
| N1005 | 498.000 | 501.125 | 500.535 | 3.875 | 4.465 |
| N1101 | 505.000 | 517.960 | 517.825 | 1.540 | 1.675 |
| N1102 | 519.500 | 531.675 | 528.085 | 7.325 | 10.915 |
| N1103 | 539.000 | 543.765 | 542.130 | 7.235 | 8.870 |
| N1104 | 551.000 | 554.550 | 554.230 | 25.450 | 25.770 |
| N1201 | 580.000 | 595.610 | 595.420 | 9.390 | 9.580 |
