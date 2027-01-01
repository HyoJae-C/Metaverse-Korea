import { haptics, buzz, shake } from './core/haptics.js';
import { RodSkins, rodKind, baitedRod, rodSkin } from './core/rod-skins.js';
import * as THREE from 'three';
import {
  t, setLanguage, getSavedLanguage, getLanguage, onLanguageChange, localName, loadLanguage, detectLanguage,
} from './core/i18n.js';
import { REGION_NAMES } from './i18n/languages.js';
import { renderLangList, renderLangDropdown } from './ui/lang-picker.js';
import {
  ID_TEXT, LOGIN_TEXT, OPERATOR_TEXT, RESERVED_TEXT, ONBOARD_TEXT, DRINK_TEXT, HOME_TEXT, GOODS_TEXT, PERFUME_TEXT, UMB_TEXT, CODE_TEXT, OUTFIT_TEXT, HAUNT_TEXT, HONK_TEXT, VENDING_TEXT, FIRST_TAXI_TEXT, LOW_TEXT, CHOOSER_TEXT, INGREDIENT_TEXT, MART_TEXT, DANCE_TEXT, PALACE_TEXT, PUNGMUL_TEXT, JM_TEXT, BOOK_SWAP_TEXT, BOOK_SIT_TEXT, COASTER_TEXT, DRONE_TEXT, FIREWORKS_TEXT, ADOPT_TEXT,
} from './i18n/game-text.js';
import { loadRegionMap, districtBoxes, districtAt, placeOf } from './core/districts.js';
import { createGraphicsQuality } from './core/graphics-quality.js';
import { SquareQuests, QUEST_REWARD, STARTER, STARTER_REWARD, tripOf } from './core/quests.js';
import { STARTER_TEXT, TRIP_TEXT, BUKCHON_TRIP_CARD, ROUTE_TIP } from './data/starter-quests.js';
import { startList, startSpot, firstStopSpot, busiestStart, askCrowds, savedStart, saveStart, ANY } from './game/first-stop.js';
import { keepPending, retryPending } from './game/referral-retry.js';
import { createShareInvite, refFromSearch } from './game/share-invite.js';
import { HighFives, CookPairs, hi5Msg, parseHi5, crowdBonus, TOGETHER_RADIUS, HI5_PAID_PER_DAY } from './core/together.js';
import { parseContest } from './core/fish-contest.js';
import { createFishContest } from './game/fish-contest.js';
import { Billboard } from './core/billboard.js';
import { WallScreen, wallNear, screenSpot } from './core/wall-screen.js';
import { LocalBoard, SupabaseBoard } from './core/board.js';
import { makeNoticeBoard, makeNewTag } from './core/notice-board-model.js';
import { noticeBoardSpots, boardRowSpots } from './core/notice-board-spots.js';
import { useGoldCoins } from './ui/gold-coin.js';
useGoldCoins(); // 🪙 shows as a gold coin everywhere
import { BoardUI, BOARD_TEXT } from './ui/board-ui.js';
import { buildWorld, COLORS, onAnyRoad } from './core/world.js';
import { buildLandmarks } from './core/landmarks.js';
import { lakeHoles } from './core/lakeshore.js';
import { setParkSignsLang } from './core/park-signs.js';
import { benchSeats, sculptureNear, hillY, ICECREAM, ICECREAM_TEXT } from './core/park-art.js';
import { yardY } from './core/cathedral-yard-ground.js';
import { terraceY } from './core/temple-terrace.js';
import { createBuddhaView } from './game/buddha-view.js';
import { createPrayer } from './game/prayer.js';
import { createHolyWater } from './game/holy-water.js';
import { createMoktak } from './game/moktak.js';
import { splitInstances } from './core/split-instances.js';
import { FarPeople } from './core/far-people.js';
import { buildStreams, streetBlockers as streamStreetBlockers, lowBlockers as streamLowBlockers, holesOf as streamHoles, streamAt, edgeSeats, streamUV } from './core/stream.js';
import { styleNameTag, EmblemCollection, RENAME_COST } from './core/emblems.js';
import { showInfoHint, INFO_TEXT, AREA } from './ui/info-labels.js'; // (the guides' panel, ui/info-ui.js, loads when asked)
import { SaunaLog } from './core/sauna.js';
import { DayPasses, DAY_PASS_TEXT } from './core/day-pass.js';
import { RideTickets } from './core/ride-tickets.js';
import { GymLog, TRAINER_NAME, TRAINER_LINES, nextTrainerLine } from './core/gym.js';
import { INSTRUCTOR_NAME, INSTRUCTOR_LINES, nextInstructorLine, classPose, YOGA_FLOW } from './core/studio.js';
import { saveLastSpot, loadLastSpot, usableSpot, spotForSize, saveLastPlace, loadLastPlace, onMap } from './core/respawn.js';
import { updateFarTextures } from './core/far-textures.js';
import { bookById } from './core/books.js';
import { FoodDex, isFood, allFoods } from './core/food-dex.js';
import { DexUI, DEX_TEXT } from './ui/dex-ui.js';
import { STAMPS } from './data/stamps.js';
import { StampBook, availableStamps, STAMP_REWARD } from './core/stamp-book.js';
import { TRAILS } from './data/trails.js';
import { TrailLog, trailProgress, trailsWith } from './core/trails.js';
import { StampStands } from './core/stamp-stands.js';
import { StampUI, STAMP_TEXT } from './ui/stamp-ui.js';
import { FAN_AT, FAN_KEEP, FAN_NOTE, ringPoly } from './core/palace-fan.js';
import { createRideChoice, rideList } from './game/ride-choice.js';
import { createPalaceView } from './game/palace-view.js';
import { createCheongwadaeNote } from './game/cheongwadae-note.js';
import { createCityHallNear } from './game/city-hall-near.js';
import { createTowerLook, HOME_LOOK, HOME_ROOM_LOOK, TOWER63_LOOK } from './game/tower-look.js';
import { adLookSpots, createAdLookHint } from './game/ad-look.js';
import { JongmyoShow } from './core/jongmyo-show.js';
import { PungmulTroupe, PLAZA_SPOT } from './core/pungmul.js';
import { JONGMYO, JongmyoBook, onSamdo, inBox, RITE_WATCH } from './data/jongmyo.js';
import { BOSINGAK, BOSINGAK_TEXT, BOSINGAK_CARD, newYearRinging, nearBell, strikeBell, bellGain } from './data/bosingak.js';
import { BosingakShow } from './core/bosingak-show.js';
import { RIDES as PARK_RIDES, DROP_T, RIDE_PRICE, RIDE_PASS, RIDE_CYCLE, canBoard, ridePhase, rideLocked, rideUntil, seatAt, wheelBottom, wheelDoorOpen, COASTER_NAME, RIDE_NAME, RIDE_EMOJI, PARK_UNIFORM } from './core/park-rides.js';
import { createRideCam, rideNear } from './game/ride-cam.js';
import { createFirstPerson } from './game/first-person.js';
import { createSpendAsk } from './game/spend-ask.js';
import { createGear } from './core/bike-gear.js';
import { createGearButton } from './game/gear-button.js';
import { createTouchSteer } from './game/touch-steer.js';
import { createTurnBack } from './game/turn-back.js';
import { createFollowCam } from './game/follow-cam.js';
import { createParkRiders } from './game/park-riders.js';
import { boarding, frameAt, rideEnds, rideFx, seatPose, trainAt, LENGTH, TRAINS, OFF as COASTER_OFF, SEATS as COASTER_SEATS, S_AIR, S_LOOP, S_LOOP_TOP, S_TUNNEL } from './core/coaster.js';
import { CoasterFx } from './ui/coaster-fx.js';
import { createNamsanCable } from './game/namsan-cable.js';
import { LocalLoveLocks, SupabaseLoveLocks, parsePair, pairMsg, PAIR_RADIUS } from './core/love-locks.js';
import { LOCK_LABELS } from './ui/love-lock-labels.js';
import { WISH, WISHES, canFloat, encodeLantern, decodeLantern, lanternAt, muralSign, wishFrom, wishTo } from './core/lanterns.js';
import { WISH_WORDS } from './data/wish-words.js';
import { BukchonUI, BK_TEXT, craftEntry, craftWear, CRAFT } from './ui/bukchon-ui.js';
import { braceletsFromCharms } from './game/knot-bracelets.js';
import { createTimedWear } from './game/timed-wear.js';
import { BUKCHON, ViewBook, PartBook, EXPLORER_REWARD, inside as inPolygonXZ, nearestAt, ground as bukchonGround } from './data/bukchon.js';
import { Enclosure, FarCull } from './core/enclosure.js';
import { buildBukchonHill, LANE_UP } from './core/bukchon-models.js';
import { createFrameRateSetting, savedRate, savedSaver } from './game/frame-rate-setting.js';
import { allSteps, buildHanoks, hanokSteps } from './core/hanok.js';
import { BukchonMarks } from './core/bukchon-marks.js';
import { createCharacter, setStreetScene, personK } from './core/character.js';
import { createCamZoom, everydayDist, ROOM_FAR, ROOM_NEAR, savedStreetDist, STREET_FAR, STREET_NEAR, streetDist } from './core/cam-zoom.js';
import { AIM_K, BIKE_BASIC, BIKE_K, CAM_K, FEET, ON_FOOT, PEOPLE_K, PACE_K, QUARTER, quarterHeights } from './core/world-scale.js';
import { createLookEditor, saveLook, loadLook } from './core/look-editor.js';
import { preloadModel, hoodOf, coversCrown, SIT_UNDER, SIT_KNEE } from './core/model-pack.js';
import { OUTFIT_ITEM, randomLook, DEFAULT_LOOK } from './data/appearance.js';
import { Receipts, sellable, resaleCoins } from './core/resale.js';
import { createUsedRack } from './game/used-rack.js';
import { CollisionMap, distSqToSeg, pointInPoly } from './core/collision.js';
import { standClear } from './core/free-spot.js';
import { Input } from './core/input.js';
import { RemotePlayers, showBubble, showBubbleEl } from './core/players.js';
import { createAreaNet } from './net/area.js';
import { claimTab, whenShown } from './core/single-tab.js';
import { WATCH } from './core/phone-preview.js';
import { watchOnline } from './net/online.js';
import { sendRate } from './net/rate.js';
import { rt as rtMeter } from './net/meter.js';
import { startWhereReports } from './net/where.js';
import { createCounts, createErrorSender, createFpsMeter, createVisit, deviceClass, firstSrc, looksAutomated, someoneNear, STAGE, STEP, startSessionReports } from './core/sessions.js';
import { startUpdateCheck, watchMissingFiles, isMissingFileError } from './core/update-check.js';
import { showUpdateBanner } from './ui/update-banner.js';
import { config } from './config.js';
import { getEmote } from './data/emotes.js';
import { WeatherSystem, WET, weatherSpeed, darkness, hourNow, holdHour } from './core/weather.js';
import { coverScene, snowUniform } from './core/snow-cover.js';
import { watchWeather } from './core/weather-watch.js';
import { applyShowNow } from './core/show-now.js';
import { Storefronts, latLonToLocal as llToLocal } from './core/storefronts.js';
import { AdPosters } from './core/ad-posters.js';
import { Zones } from './core/zones.js';
import { interiorLoaded, loadInterior, warmInterior, roomKit } from './game/interior-loader.js';
import { createStoreDescs } from './game/store-descs.js'; // rooms: core/interior.js, loaded at the first door
import { isDining, coinPrice, foodIcon, FOOD_BITES, mealSync, parseBite } from './core/dining.js';
import { furnitureById, setPhotoSrc as setFramedSrc } from './core/furniture.js';
import { ShopUI, Cart, coinsFor, goodsKind, itemSoon, shownStores } from './ui/shop-ui.js';
import { hanbokById, isHanbokModel } from './data/hanbok.js';
import { timeLeft, isRenting } from './core/hanbok-rental.js';
import { GiftBox, parseGift } from './core/gifts.js';
import { GiftUI, GIFT_TEXT } from './ui/gift-ui.js';
import { ML as MARKET_L } from './ui/kimchi-sell-ui.js';
import { BOSS_LINES } from './ui/market-text.js';
import { lazyPanel } from './core/lazy-panel.js'; // panels downloaded on first use
import { inPoly } from './core/geom.js'; // (which gu a point is in: a quest person's place)
// (The classes' long texts load with the class: game/cooking-classes.js.)
import { KIMCHI_LABELS as KIMCHI_TEXT, JAPCHAE_LABELS as JAPCHAE_TEXT, KIMBAP_LABELS as KIMBAP_TEXT, TTEOK_LABELS as TTEOK_TEXT, BIBIMBAP_LABELS as BIBIMBAP_TEXT } from './ui/cooking-labels.js';
import { PochaUI, L, fmt } from './ui/pocha-ui.js';
import { Bag, giftEntry, isCosmetic } from './core/bag.js';
import { PhotoStore } from './core/ride-photos.js';
import { perfumeIndex, Scent, SPRAYS, STYLES, PUFF_NEAR, nextPuff, onSale } from './core/perfume.js';
import { ScentFx } from './core/scent-fx.js';
import { BagUI, BAG_TEXT } from './ui/bag-ui.js';
import { RUNWAY_STORE } from './core/runway-game.js';
import { RunwayLine, lineMsg, parseLineMsg, LINE_HI_S } from './core/runway-line.js';
import { WordFx, pickPerfect, GOOD_FX, WORDS as RUNWAY_WORDS, pickWord, wordColor, tierOf, runwayMsg, parseRunwayMsg, wobbleAt, WOBBLE_S } from './core/runway-fx.js';
import { poseKind, poseAt, POSE_S } from './core/runway-poses.js';
import { parseTarot } from './core/tarot-queue.js';
import { parseStar } from './core/star-msg.js';
import { BuskingZones } from './core/busking.js';
import { createBuskingPlay } from './game/busking-play.js';
import { buskingGroundY } from './core/busking-layout.js';
import { parseRaceMsg } from './core/pool.js';
import { DOME_TEXT, DOME_SHOUT, chantPhrase } from './data/dome-text.js';
import { BASKET_OPEN } from './ui/basketball-labels.js';
import { Skater, PARK_SPEED } from './core/skatepark.js';
import { dayKey } from './core/daily.js';
import { initInstall } from './ui/install-ui.js';
import { DuckUI } from './ui/duck-ui.js';
import { makeMascotHead } from './core/mascot.js';
import { droneShowAt, ALERT_SECONDS, LIFT_SECONDS } from './core/drone-show.js';
import { fireworksAt, nearYeouido, PHOTO_TIME as FIREWORKS_PHOTO, FINALE_TIME as FIREWORKS_FINALE, ALERT_SECONDS as FIREWORKS_ALERT, DUSK_SECONDS as FIREWORKS_DUSK } from './core/fireworks-show.js';
import { karaokeMsg, parseKaraoke } from './core/karaoke-game.js';
import { createDuckBoats } from './game/duck-boats.js';
import { createHanParks } from './game/han-parks.js';
import { createNightCarts } from './game/night-carts.js';
import { whyNoTaxi } from './core/taxi.js';
import { createBungeoTruck } from './game/bungeo-truck.js';
import { createDalgonaCart } from './game/dalgona-cart.js';
import { createXmasMarket } from './game/xmas-market.js';
import { CART, CART_SPEED } from './game/zoo-carts.js';
import { createZooSounds } from './game/zoo-sounds.js';
import { createRainbowFountain } from './game/rainbow-fountain.js';
import { JOB_TEXT, jobOf } from './core/jobs.js';
import { createCareer } from './game/career.js';
import { hiringTexture, drawHiring, wallPoster, doorSticker, assignSpots } from './core/hiring-ads.js';
import { supportTexture, pickSupportSpots } from './core/support-poster.js';
import { BeautyUI } from './ui/beauty-ui.js';
import { CounterUI, heldFor } from './ui/counter-ui.js';
import { BEAUTY_SHOPS, BEAUTY_ICON, isClinic } from './core/beauty.js';
import { KpopRoom } from './ui/kpop-room.js';
import { parseKpop } from './data/kpop.js';
import { parseFilm } from './data/films.js';
import { trophy, TROPHY_RARITY, catchBubble, showMs } from './ui/fishing-ui.js';
const fishPanels = () => import('./ui/fishing-panels.js'); // (the rod, market and book panels: on first use)
import { FishBag, FishDex, FishStats, FishPity, FISH, fishById, resetFishBookOnce } from './core/fishing.js';
import { createFishingRig } from './game/fishing-rig-door.js';
import { HELD_KINDS, COFFEE_SIPS, giftKind, SNACKS } from './core/held.js';
import { isStick, stickEntry } from './core/lipstick.js';
import { createLipstick } from './game/lipstick.js';
import { createFishBait } from './game/fish-bait.js';
import { createCameraKit } from './game/camera-kit.js';
import { FRAMES, FramedStore, parseFramed } from './core/photo-frames.js';
import { cameraEntry, cameraHeld } from './core/camera.js';
import { createDishUpgrade } from './game/dish-upgrade.js';
import { baitEntry } from './core/bait.js';
import { CloudSave } from './core/cloud-save.js';
import { Inventory, ITEMS, isWorn, parseTandem, tandemMsg } from './core/inventory.js';
import { closetKind, closetColor } from './core/closet.js';
import { RETIRED } from './data/wearables.js';
import { SEATS, seatPosition } from './core/bikes.js';
import { DISTRICT_NAME } from './ui/district-names.js';
import { Music, Sfx } from './core/music.js';
import { MotionSound, honkKind, honkMsg, parseHonk, hearGain } from './core/motion-sound.js';
import { SoundFiles } from './core/sound-files.js';
import { Garage, BODY_SKINS, RIDE_ICON as VEHICLE_ICON, rideCode } from './core/bike-garage.js';
import { Wallet, demoAd, kstDay, opIdFor, newOpId } from './core/wallet.js';
import { PROMOS } from './data/promos.js';
import { won } from './core/money.js';
import { loadH5Ads, rewardedShow } from './core/h5-ads.js';
import { mountSideAd, sideAdOn } from './core/side-ad.js';
import { Safety, filterText } from './core/safety.js';
import { Pets } from './core/pets.js';
import { SEA_STORE } from './core/zoo-rooms.js';
import { skipHiddenMatrices } from './core/visible-matrices.js';
import { createScreenCovered } from './game/screen-covered.js';
import { StreetNpcs, makeNpc, say, placeLabels, PHRASES } from './core/npcs.js';
import { RoadGraph, RouteLine } from './core/route.js';
import { cleanName, readIdentity, saveIdentity, isReservedName, isDefaultName, defaultNamePrefix, localDefaultName, renameState } from './core/identity.js';
import { customPetName, setPetName, PET_NAME_MAX } from './core/pet-names.js';
import { createPetCare, PET_NAME_TEXT, petName } from './game/pet-care.js';
import { createFrisbee, FRISBEE_TEXT, hasFrisbee } from './game/frisbee.js';
import { createGinkgo, describeNuts, STINK_ID, STINK_MS, STINK_FX } from './game/ginkgo.js';
import { newFrisbee } from './core/frisbee.js';
import { createSubway } from './game/subway.js';
import { createNoBikeStairs } from './game/no-bike-stairs.js';
import { createRoomCache } from './game/room-cache.js';
import { createGpuJanitor } from './game/gpu-janitor.js';
import { createDining, DINE_TEXT } from './game/dining.js';
import { createPicnic, hasMat, MAT_TEXT } from './game/picnic.js';
import { SNOW_LABELS } from './game/snow-labels.js';
import { lawnFrom } from './core/picnic-mat.js';
import { goodsNames } from './core/goods-names.js';
import { parseSnowMsg } from './core/snowballs.js';
import { createBeauty } from './game/beauty.js';
import { NavGrid, nearestOnPoly, trimPoly, pointAhead } from './core/nav-grid.js';
import { createNavWindow, createRoutePlanner } from './core/nav-window.js';
import { LocalFriends } from './core/friends.js';
import { SubwayEntrances, VENDING_DRINKS, ROUTE_MAP_TEXT, loopOrder, gateAt, GATE_X, DOOR_Z, FARE, blockersOf, holeOf, footprintOf, toWorld, outsideOf, PIT } from './core/subway.js';
import { BIKE_LABELS as BIKE_TEXT } from './ui/bike-labels.js';
import { RINK_FENCE } from './core/bumper-cars.js';
import { createArcadeDoor } from './game/arcade-door.js';
import { createBoardGames, BOARD_GAMES_OPEN } from './game/board-games.js';
import { createBasketball } from './game/basketball.js';
import { createFolkYard } from './game/folk-yard.js';
import { createBalloonClown, restoreBalloon, balloonKind } from './game/balloon-clown.js';
import { createParkTickets } from './game/park-tickets.js';
import { createMirrorMaze } from './game/mirror-maze.js';
import { createRideThrill, THRILL_RIDES } from './game/ride-thrill.js';
import { createSkate } from './game/skate.js';
import { createRoomTips } from './game/tips.js';
import { parseTaxi } from './core/taxi-share.js';
import { createDecor } from './game/decor.js';
import { createBodyPillow } from './game/body-pillow.js';
import { createUmbrella } from './game/umbrella.js';
import { UMBRELLAS, umbrellaId } from './data/umbrellas.js';
import { createClubs } from './game/clubs.js';
import { createMusicCafe } from './game/music-cafe.js';
import { createCarolMusic } from './game/carol-music.js';
import { inCarolSeason } from './data/carol-records.js';
import { createLiveStage, placeClosed } from './game/live-stage.js';
import { createHatWorkshop } from './game/hat-workshop.js';
import { createDelivery } from './game/delivery.js';
import { createMissionSpot } from './game/mission-spot.js';
import { createChat } from './game/chat.js';
import { createGifts } from './game/gifts.js';
import { createWrapGifts } from './game/wrap-gifts.js';
import { parseWrap } from './core/wrap.js';
import { GiftReceipts } from './core/gift-receipts.js';
import { createBank } from './game/bank.js';
import { createWeeklyTitles } from './game/weekly-titles.js';
import { createHanbokRental } from './game/hanbok-rental.js';
import { createSaunaTowel } from './game/sauna-towel.js';
import { createCookingClasses } from './game/cooking-classes.js';
import { createHelpBook } from './game/help-book.js';
import { createRecipeBook } from './game/recipe-book.js';
import { createEmoteWheel } from './ui/emote-wheel.js';
import { quickChatDoor } from './game/quick-chat-door.js';
import { createDaily } from './game/daily.js';
import { parseSkyMsg } from './game/sky-codes.js';
import { parseHeliMsg } from './core/heli-msg.js';
import { parseTunnelMsg } from './core/tunnel.js';
import { createLedger } from './ui/ledger-ui.js';
import { hillGround } from './core/hill-ground.js';
import { createHanBridges } from './game/han-bridges.js';
import { createNamsanWalk } from './game/namsan-walk.js';
import { createDrawnFloor } from './game/drawn-floor.js';
import { createNanjiWalk } from './game/nanji-walk.js';
import { createOksuWalk } from './game/oksu-walk.js';
import { createHyeonchungwonWalk } from './game/hyeonchungwon-walk.js';
import { createBukhansanWalk } from './game/bukhansan-walk.js';
import { createMokdongNear } from './game/mokdong-near.js';
import { createBotanicNear } from './game/botanic-near.js';
import { createSeonjeongneungNear } from './game/seonjeongneung-near.js';
import { createGimpoWalk } from './game/gimpo-walk.js';
import { createGyeongnidanNear } from './game/gyeongnidan-near.js';
import { createNaksanNear } from './game/naksan-near.js';
import { createNeonAlleyNear } from './game/neon-alley-near.js';
import { createNorthWallNear } from './game/north-wall-near.js';
import { northGround } from './core/north-ground.js';
import { ridgeGround } from './core/ridge-ground.js';
import { createSeoulDalNear } from './game/seoul-dal-near.js';
import { createBoatTaxiNear } from './game/boat-taxi-near.js';
import { createPotatoMarketNear } from './game/potato-market-near.js';
import { createTandemRentalNear } from './game/tandem-rental-near.js';
import { createClimbWallNear } from './game/climb-wall-near.js';
import { createArcheryNear } from './game/archery-near.js';
import { createRecurveNear } from './game/recurve-near.js';
import { createFarmNear } from './game/farm-near.js';
import { createSeedShopNear } from './game/seed-shop-near.js';
import { FarmJournal } from './core/farm-journal.js';
import { setXpPlay, xpPlay } from './core/xp-play.js';
import { createLanternParadeNear } from './game/lantern-parade-near.js';
import { createTempleLanterns } from './game/temple-lanterns-near.js';
import { createTempleMonksNear } from './game/temple-monks-near.js';
import { sunsetNote } from './game/sunset-spot.js';
import { createSeatFit } from './game/seat-fit.js';
import { askMyServerName, offerSignIn } from './game/my-server-name.js';
import { onDid } from './core/did.js';
import { cycleMs, NIGHT_FROM } from './core/show-clock.js';

const BASE = import.meta.env.BASE_URL;
const DEBUG_TOP = Number(new URLSearchParams(location.search).get('top')) || 0;
const $ = (id) => document.getElementById(id);
// The bag's item lists move in and out of the bag panel as its tabs change,
// so they're looked up once (a detached node isn't found by id).
const itemEls = {};
const itemEl = (id) => (itemEls[id] ||= $(id));

// Safety net: if the player or the camera ever ends up at an invalid
// position (NaN), put them back at the last good one, and show a short note
// with the details so the cause can be found from a screenshot. Set up
// first so a failure while the world loads shows up too.
const lastGood = { x: 0, z: 0, yaw: 0, ok: false };
let errBox = null;
// Problems are also counted for the operator's numbers once the cloud is up
// (see onProblem below); ones before that wait here.
let onProblem = null;
const earlyProblems = [];
function reportProblem(msg) {
  console.error('[mk]', msg);
  if (onProblem) onProblem(msg); else if (earlyProblems.length < 5) earlyProblems.push(msg);
  if (!errBox) {
    errBox = document.createElement('div');
    errBox.className = 'err-box';
    document.body.append(errBox);
  }
  // In words a player understands, in their language; the technical line
  // stays underneath, small, for a screenshot to the operator.
  const b = document.createElement('b'), small = document.createElement('small');
  b.textContent = '⚠️ ' + t('error.soft');
  small.textContent = String(msg).slice(0, 300);
  errBox.replaceChildren(b, small);
  errBox.hidden = false;
  clearTimeout(errBox.t);
  errBox.t = setTimeout(() => { errBox.hidden = true; }, 15000);
}
addEventListener('error', (e) => {
  const msg = `${e.message} @ ${(e.filename || '').split('/').pop()}:${e.lineno}:${e.colno}`;
  // Not our code: scripts an app's built-in browser (Threads, Instagram,
  // KakaoTalk…) or an extension puts into the page ("onReady is not defined")
  // and other sites' scripts ("Script error."). Counted, but no warning box:
  // the game is fine and the box made players think it was broken.
  if (!/\/(assets|src)\//.test(e.filename || '')) { console.warn('[mk] page script:', msg); onProblem?.('ext: ' + msg); return; }
  reportProblem(msg);
});
addEventListener('unhandledrejection', (e) => {
  const msg = 'promise: ' + (e.reason?.message || e.reason);
  // A game file that didn't download: the refresh banner says so (see
  // watchMissingFiles below); counted, but no "small problem" box.
  if (isMissingFileError(msg)) { console.warn('[mk]', msg); if (onProblem) onProblem(msg); else if (earlyProblems.length < 5) earlyProblems.push(msg); return; }
  reportProblem(msg);
});

// Google ads (AdSense): the script for the rewarded "Watch an ad" button,
// loaded early so the start screen's banner (wide computer screens) can fill.
{
  const ad = WATCH ? {} : config.rewardedAd; // (no ads in an operator's view)
  const google = ad.provider === 'h5' || sideAdOn(config.sideAd, ad.client);
  loadH5Ads(google ? ad : {});
  mountSideAd({ cfg: config.sideAd, client: ad.client, test: ad.test });
}

// Cloud save (guest account on Supabase). Runs before anything reads saved
// data, so a newer save from the server is in place first. Skipped in
// automated test rooms.
const cloud = new CloudSave(config.netProvider === 'supabase' && !new URLSearchParams(location.search).has('debug') ? config.net : null);
// The region list and region file start downloading now, while the cloud
// save is checked (up to 3 s when the save server can't be reached, as in
// mainland China). A failed download is tried twice more: on a shaky
// connection the first try is often the one that drops.
const getJson = async (url, tries = 3) => {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return await r.json();
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((ok) => setTimeout(ok, 800 * i));
    }
  }
};
const regionStart = getJson(`${BASE}regions/index.json`).then((index) => {
  // ?region= picks a region; an unknown id (an old ?region=seongsu link) falls back to the default.
  const asked = new URLSearchParams(location.search).get('region');
  const id = index.regions.some((r) => r.id === asked) ? asked : index.default;
  return getJson(`${BASE}regions/${id}/region.json`).then((region) => ({ index, id, region }));
});
regionStart.catch(() => {}); // awaited below; this only avoids an early "unhandled" note
// A page nobody is looking at yet (prerendered while typing the address,
// opened or restored in the background) must not take the save from the
// tab being played: it waits until it is shown. Then this tab claims the
// game first, so an older tab of this browser steps aside before the save
// below is claimed for this page (else the older tab read the save change
// as "another device", Yozi 2026-11-15). The notice itself waits for
// stepAside (below).
await whenShown();
let tabTaken = false;
let onTabTaken = null;
const releaseTab = claimTab(() => { tabTaken = true; cloud.stop(); onTabTaken?.(); });
await cloud.load();
// This play session's counts for the operator's retention numbers
// (core/sessions.js); the reports start once the world is up (see below).
const playCounts = createCounts(rtMeter);
// The loading funnel (core/sessions.js createVisit): page open → pressed
// Play → world loaded → a minute of play. (Test rooms run with ?debug,
// which has no cloud, so nothing is sent from them.)
let firstVisit = true;
try { firstVisit = !localStorage.getItem('mk.made'); } catch { /* storage blocked */ }
const visitDevice = deviceClass({ touch: navigator.maxTouchPoints > 0, width: screen.width, height: screen.height });
const automated = looksAutomated(); // crawlers stay out of the funnel (core/sessions.js)
const visit = createVisit({
  send: (r) => (automated ? true : cloud.reportVisit(r)),
  isNew: firstVisit, device: visitDevice, src: firstSrc(location.search), readyMs: performance.now(),
});
visit.reach(STAGE.OPEN);
// Errors: counted in the session and the message (digits removed, no
// account id) sent for the operator's error list, a few per visit.
const sendError = createErrorSender((m) => cloud.reportError(m));
onProblem = (msg) => { if (!msg.startsWith('ext: ')) playCounts.error(); sendError(msg); }; // ('ext: ' = not our code, see above)
for (const m of earlyProblems.splice(0)) onProblem(m);
// Country statistics for the operator page: a guess from the time zone,
// once a day per account (core/country.js). Loaded on the side; never waits.
if (cloud.user) import('./core/country.js').then(({ reportCountryOnce }) => reportCountryOnce({ uid: cloud.user.id, send: (g) => cloud.reportCountry(g) })).catch(() => {});

// ---------- Start screen ----------
const { id: regionId, region } = await regionStart;
// Realtime room name. Automated tests pass ?debug&room=<name> to get a private
// room, so real visitors on the live site never mix into a test.
const testRoom = new URLSearchParams(location.search).has('debug') && new URLSearchParams(location.search).get('room');
const roomId = testRoom ? `${regionId}~${testRoom.replace(/[^\w-]/g, '').slice(0, 32)}` : regionId;


// Coming back: where you left off (the district of the saved spot), not the
// first stop again. Only the very first visit says "First stop".
let lastPlace = loadLastPlace();
function refreshStartText() {
  const lang = getLanguage();
  const lastName = lastPlace && (localName(DISTRICT_NAME[lastPlace], lang) || lastPlace.charAt(0).toUpperCase() + lastPlace.slice(1));
  $('start-region').textContent = lastName ? t('start.last', { place: lastName }) : t('start.region', {
    region: localName(DISTRICT_NAME[firstStopSpot(region)?.district], lang) || localName(REGION_NAMES[regionId], lang) || localName(region.name, lang), // new players start on Seongsu Square unless they pick another start (region.json spawn.starts)
    city: localName(REGION_NAMES.seoul, lang),
  });
  const input = $('nickname');
  input.placeholder = t('start.defaultName');
  document.title = t('app.title');
}

// Only the saved language is downloaded (i18n/languages.js); wait for it so
// the start screen doesn't flash English first.
{ const code = getSavedLanguage() || detectLanguage(); await loadLanguage(code); setLanguage(code); } // the browser's language until you pick one (boot.js)
document.getElementById('boot-note')?.remove(); // index.html's "Loading…" line: the game is up
document.body.dataset.gameUp = '1'; // (boot.js stops drawing the language picker)
let lookWaits = false; // a first visit's character screen is waiting for the open language list (below)
const pickLang = (code) => {
  setLanguage(code);
  renderLangDropdown($('lang-grid'), pickLang);
  renderLangDropdown($('lang-grid-look'), pickLang); // the same picker on the character screen
  if (lookWaits || ($('step-look').classList.contains('first') && $('step-look').getClientRects().length)) { lookWaits = false; showLook(); } // (its ✨ line in the new language)
  renderLangList($('lang-grid-2'), (c) => {
    pickLang(c);
    $('lang-overlay').hidden = true;
  });
};
pickLang(getLanguage());
onLanguageChange(refreshStartText);
if (matchMedia('(min-width: 1000px) and (min-height: 601px)').matches) import('./ui/start-info.js').then((m) => { m.showStartInfo($('start-info')); m.moveWall($('start')); }).catch(() => {}); // computers: today's shows, news and keys on the first card, and the pictures beside it move
refreshStartText();
try {
  $('nickname').value = localStorage.getItem('mk.name') || '';
} catch { /* ignore */ }

// Load the map while the player is choosing a language.
// (One map file, or several districts joined into one city: core/districts.js.)
// A phone on a weak signal can drop one request ("Load failed"): try each
// file up to three times before giving up, so one hiccup doesn't stop the game.
const fetchMapFile = (file) => {
  const get = (tries) => fetch(`${BASE}regions/${regionId}/${file}`).then((r) => {
    if (r.status === 404) throw Object.assign(new Error('no map'), { code: 'noMap' });
    if (!r.ok) throw new Error('map ' + r.status);
    return r.json();
  }).catch((e) => (e.code === 'noMap' || tries <= 1 ? Promise.reject(e) : new Promise((ok) => setTimeout(ok, 1500)).then(() => get(tries - 1))));
  return get(3);
};
const mapPromise = QUARTER ? import('./game/quarter-map.js').then((q) => loadRegionMap(region, q.quarterFetch(fetchMapFile)).then((m) => q.loadQuarter(m, region, fetchMapFile))) // (the real blocks at 1/4)
  : Promise.all([loadRegionMap(region, fetchMapFile), import('./game/quarter-landmarks.js')]).then(([m, q]) => { q.realGreenhouse(m); return m; }); // (the botanic park's lid is made for its real spot)
// And the player's character model, so it is ready when they walk in.
preloadModel(loadLook());

// Step 1: language → (guests: Google or guest?) → character + nickname.
// Name and character stay fixed for a while once chosen (core/identity.js).
let editor = null;
let identity = readIdentity();
// Made a character here before (mk.made since the start screen remembers it;
// older saves: a look plus a saved spot in town).
const isReturning = () => {
  try { return !!localStorage.getItem('mk.made') || (!!localStorage.getItem('mk.look') && !!localStorage.getItem('mk.lastSpot')); } catch { return false; }
};
const firstScreenIsLook = () => !isReturning() && !navigator.webdriver && !new URLSearchParams(location.search).has('login');
const askLogin = () => (cloud.status === 'cloud' && cloud.guest) || new URLSearchParams(location.search).has('login');
function showLook() {
  $('step-lang').hidden = true;
  $('step-login').hidden = true;
  $('step-look').hidden = false;
  visit.toStep(STEP.LOOK);
  editor ||= createLookEditor({ optionsEl: $('look-options'), canvas: $('look-preview'), randomBtn: $('look-random') });
  // Coming back: the character is already made, so no clothes to pick here
  // (change them later at the clothes shop or from your items).
  // Name too: it is kept, and changed at the name tag workshop.
  const returning = isReturning();
  $('step-look').classList.toggle('returning', returning);
  $('step-look').classList.toggle('first', firstScreenIsLook());
  if (returning) {
    $('nickname').value = identity.name || localStorage.getItem('mk.name') || '';
    $('nickname').readOnly = true;
  }
  $('look-lock').textContent = (returning ? '👋 ' : '✨ ') + L(returning ? ID_TEXT.back : ID_TEXT.first);
  $('look-lock').hidden = false;
  // New players all start in front of the welcome guide on Seongsu
  // Square (the first start in region.json; Gwanghwamun until 2026-12-25): no "where first?" choice up
  // front (Yozi 2026-11-27: fewer first choices; the guide shows the way).
  // A start kept from a refresh mid-welcome stays (game/first-stop.js).
  const keys = startList(region).map((it) => it.k);
  if (!keys.includes(startPick)) startPick = keys[0] || null;
}
let startPick = savedStart(); // where a new player starts (region.json spawn.starts, or ANY)
// Made a character already: go straight into town after the language (and
// login) step, with no name or clothes to pick (see startNow below).
let startNow = null;
const lookOrStart = () => (isReturning() && startNow ? startNow() : showLook());
$('next-btn').disabled = false; // (boot.js kept it off until now)
visit.toStep(STEP.READY);
// Sign-in is offered, not asked: new players go straight to their character
// (a "keep your progress?" screen before seeing the game lost players), and
// Google sits in a small link here for anyone with a save on another device
// (?login opens it as before). Linking later: ❓ Settings.
for (const id of ['login-link', 'login-link-look']) {
  $(id).hidden = !askLogin();
  $(id).onclick = (e) => { e.preventDefault(); showLogin(); };
}
// A first visit opens on the character screen itself: language (a small
// picker at its top), character, name and Start on one screen, with no
// "Next" before it. In the week after the step log went in, 42 of 74 new
// visits left on the language screen without pressing Next (2026-12-09).
// Someone with the language list open picks first, so the screen doesn't
// change under their finger. Coming back keeps Next: it goes straight in.
// (Automated browsers keep the two steps, as the e2e runs press Next.)
if (firstScreenIsLook()) {
  if ($('lang-grid').querySelector('.lang-list:not([hidden])')) lookWaits = true;
  else showLook();
}
$('next-btn').onclick = () => {
  visit.toStep(STEP.NEXT);
  if (new URLSearchParams(location.search).has('login')) showLogin();
  else lookOrStart();
};
function showLogin() {
  $('step-lang').hidden = true;
  $('step-look').hidden = true;
  $('step-login').hidden = false;
  $('login-title').textContent = L(LOGIN_TEXT.title);
  $('login-text').textContent = L(LOGIN_TEXT.text);
  $('login-google').textContent = 'G  ' + L(LOGIN_TEXT.google);
  $('login-guest').textContent = L(LOGIN_TEXT.guest);
  $('login-note').textContent = L(LOGIN_TEXT.note);
  // Google's own button where it works (shows this site's name on Google's
  // screen); otherwise the redirect button below stays.
  cloud.renderGoogleButton($('login-google-gis'), () => (freshStart() ? 'signin' : 'link'), {
    locale: gisLocale(),
    onError: (err) => { $('login-note').textContent = t(err === 'taken' ? 'cloud.taken' : 'cloud.notReady'); },
  }).then((ok) => { $('login-google').hidden = ok; });
}
$('login-guest').onclick = lookOrStart;
// Operator badge (🛡️): on the name tag; others see it only once the server
// confirms the name is an operator's (supabase/005_operators.sql).
const opChecks = new Map(); // name -> Promise<boolean>, once per session
function isOperatorName(name) {
  if (!opChecks.has(name)) opChecks.set(name, cloud.isOperator(name));
  return opChecks.get(name);
}
// Weekly titles over the name tag and the 🏆 ranking board (game/weekly-titles.js).
const weeklyTitles = createWeeklyTitles({
  cloud, get nickname() { return nickname; }, get myLook() { return myLook; },
  wear: (patch) => {
    myLook = { ...myLook, ...patch };
    for (const k of Object.keys(patch)) if (patch[k] == null) delete myLook[k];
    saveLook(myLook);
    setLook(myLook);
  },
  restyleMe: () => styleMyTag(currentLook),
  markOf: (name) => markOfName(name), get myMark() { return myMark; },
});
let myMark = null; // my level's mark (game/player-level.js onMark)
function styleMyTag(look) { styleNameTag(myTag, nickname, look, { operator: !!look.op, mark: myMark, lang: getLanguage(), title: weeklyTitles.myTitle(look) }); }
// Names: Hangul, English letters, numbers and spaces (checked while typing,
// after an IME has finished composing a syllable).
const NAME_HINT = { en: 'Korean or English letters and numbers only.', ko: '한글, 영어, 숫자만 쓸 수 있어요.', ja: '韓国語（ハングル）・英字・数字のみ使えます。', zh: '只能使用韩文、英文字母和数字。' };
const tidyName = (e) => {
  if (e?.isComposing) return;
  const el = $('nickname'), v = cleanName(el.value);
  if (v !== el.value) { el.value = v; $('look-lock').textContent = '✏️ ' + L(NAME_HINT); $('look-lock').hidden = false; }
};
$('nickname').addEventListener('input', tidyName);
// The funnel's "changed something" step: a colour, a hairstyle, 🎲 or a name.
for (const id of ['look-options', 'look-random']) $(id).addEventListener('click', () => visit.toStep(STEP.TOUCHED));
$('nickname').addEventListener('input', () => visit.toStep(STEP.TOUCHED));
$('nickname').addEventListener('compositionend', tidyName);
$('nickname').value = cleanName($('nickname').value);
// Progress on this device: link it to Google (same save). A fresh start:
// sign in, which also finds an account used on another device.
const freshStart = () => !localStorage.getItem('mk.name') && !localStorage.getItem('mk.wallet');
const GIS_LOCALE = { zh: 'zh-CN', hant: 'zh-TW' };
const gisLocale = () => GIS_LOCALE[getLanguage()] || getLanguage();
$('login-google').onclick = async () => {
  const err = freshStart() ? await cloud.signInGoogle() : await cloud.linkGoogle();
  if (err) $('login-note').textContent = t(err === 'taken' ? 'cloud.taken' : 'cloud.notReady');
};
$('back-btn').onclick = () => {
  $('step-look').hidden = true;
  $('step-lang').hidden = false;
};
const optionalJson = (file) => fetch(`${BASE}regions/${regionId}/${file}`)
  .then((r) => (r.ok ? r.json() : null)).catch(() => null);
const splitterPromise = QUARTER ? import('./game/split-mesh.js').catch(() => null) : null;
const storesPromise = optionalJson('stores.json');
const homesPromise = optionalJson('homes.json');
const zonesPromise = optionalJson('zones.json');
const seoulPromise = optionalJson('seoul.json'); // the gu overview on the map (scripts/build-seoul.mjs)
let seoulGu = null; // (its gu outlines once loaded: a quest's person says which gu they are in)
seoulPromise.then((s) => { seoulGu = s?.gu || null; });
if (QUARTER) Promise.all([seoulPromise, import('./game/quarter-credits.js'), mapPromise]).then(([s, q, m]) => q.quarterCredits(s, m, `${BASE}regions/${regionId}/quarter/fill/`)); // (whose data the streets are: map corner + Settings)

// A new player may name the friend who invited them (optional): the server
// pays that friend (supabase/025_referrals.sql). True once it was taken.
let referralSent = false;
await new Promise((resolve) => {
  // A new name must not be in use by someone else (checked on the server
  // when it is set up; see supabase/003_names.sql).
  let busy = false;
  // The friend's name: a name nobody has (or your own) stops here so it can
  // be fixed or cleared. Anything else (server not set up, offline, named
  // someone before) lets the player in without a word.
  const referral = async () => {
    const el = $('referrer');
    const who = cleanName(el.value).trim();
    if (isReturning() || !who) return true;
    busy = true;
    $('start-btn').disabled = true;
    const r = await cloud.claimReferral(who);
    busy = false;
    $('start-btn').disabled = false;
    if (r === 'nobody' || r === 'self') {
      $('status').textContent = t(r === 'self' ? 'referral.self' : 'referral.nobody');
      $('referrer-field').hidden = false;
      $('referrer-open').hidden = true;
      el.classList.add('bad');
      el.focus();
      return false;
    }
    if (r === 'ok') referralSent = true;
    if (r === 'offline') keepPending(localStorage, who); // sent again once in town
    el.value = '';
    return true;
  };
  const go = async () => {
    if (busy) return;
    const name = cleanName($('nickname').value).trim();
    if (isDefaultName(name)) {
      // No name (or just "여행자"): the server hands out the next number,
      // 여행자100, 여행자101, …, reserved for this account like any name.
      busy = true;
      $('start-btn').disabled = true;
      const prefix = defaultNamePrefix(t('start.defaultName'));
      const given = (await cloud.claimDefaultName(prefix)) || localDefaultName(prefix);
      busy = false;
      $('start-btn').disabled = false;
      $('nickname').value = given;
      if (isReturning()) {
        identity = { ...identity, name: given };
        saveIdentity(identity);
      }
      if (await referral()) resolve();
      return;
    }
    if (!isReturning() && isReservedName(name)) {
      $('status').textContent = L(RESERVED_TEXT);
      $('nickname').classList.add('bad');
      $('nickname').focus();
      return;
    }
    if (!isReturning() && name) {
      busy = true;
      $('start-btn').disabled = true;
      $('status').textContent = '';
      const r = await cloud.claimName(name);
      busy = false;
      $('start-btn').disabled = false;
      if (r === 'taken') {
        $('status').textContent = t('name.taken');
        $('nickname').classList.add('bad');
        $('nickname').focus();
        return;
      }
    } else if (name) {
      // A name made before names were reserved: reserve it now so newcomers
      // can't take it (no answer needed; an old clash just stays as it is).
      cloud.claimName(name);
    }
    if (await referral()) resolve();
  };
  $('referrer-open').onclick = () => {
    $('referrer-open').hidden = true;
    $('referrer-field').hidden = false;
    $('referrer').focus();
  };
  // Came from a friend's invite link (game/share-invite.js): their name is
  // filled in, and the folded friend field opens to show it.
  if (!isReturning() && !$('referrer').value) $('referrer').value = refFromSearch(location.search, cleanName);
  if ($('referrer').value) { $('referrer-open').hidden = true; $('referrer-field').hidden = false; }
  $('referrer').addEventListener('input', (e) => {
    if (!e.isComposing) { const v = cleanName(e.target.value); if (v !== e.target.value) e.target.value = v; }
    $('referrer').classList.remove('bad');
    if ([t('referral.self'), t('referral.nobody')].includes($('status').textContent)) $('status').textContent = '';
  });
  $('referrer').onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) go();
  };
  $('nickname').addEventListener('input', () => {
    $('nickname').classList.remove('bad');
    if ($('status').textContent === t('name.taken')) $('status').textContent = '';
  });
  if (WATCH) { showLook(); resolve(); return; } // (an operator's view: no start screen)
  startNow = () => {
    showLook();
    $('step-look').classList.add('quick'); // only the loading line shows
    go();
  };
  // Back from Google sign-in with a character already made: straight in.
  let fromGoogle = false;
  try { fromGoogle = !!sessionStorage.getItem('mk.oauth'); sessionStorage.removeItem('mk.oauth'); } catch { /* ignore */ }
  if (fromGoogle && isReturning()) startNow();
  $('start-btn').onclick = go;
  $('start-btn').onmousedown = (e) => e.preventDefault(); // the name keeps its focus: leaving it hides its hint, the button jumps up from under the finger and the press is lost
  // Note: a handler body, not an expression. Returning false from an
  // on-handler cancels the key, which blocked typing in this field.
  $('nickname').onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) go();
  };
});
$('status').textContent = '';
visit.reach(STAGE.PRESSED); // loading time counts from here
// Locked name/character win over whatever the form says; a new choice
// starts its lock.
// Costumes are bought now, so only the name is locked.
if (!isReturning()) {
  identity = { ...identity, name: cleanName($('nickname').value).trim(), nameAt: Date.now() };
  saveIdentity(identity);
}
try { localStorage.setItem('mk.made', '1'); } catch { /* ignore */ }
// Where a new player starts (until the welcome is done, a refresh too): the
// start they picked, or for "anywhere" the one with the most people near it
// right now (asked here, used once the map is up). Null: not new.
const startChoice = (() => {
  try {
    const v = localStorage.getItem('mk.onboard');
    if (v != null ? Number(v) >= 2 : !!loadLastSpot()) return Promise.resolve(null);
  } catch { return Promise.resolve(null); }
  const starts = startList(region), keys = starts.map((it) => it.k);
  if (!keys.length) return Promise.resolve(null);
  if (startPick !== ANY) { const k = keys.includes(startPick) ? startPick : keys[0]; saveStart(k); return Promise.resolve(k); }
  return (async () => {
    const zs = await zonesPromise; // a "square" start: the main square (zones.json's first zone)
    const sq = zs?.zones?.[0]?.at;
    const spots = keys.map((k) => { const sp = startSpot(region, k); return sp?.square ? { x: sq?.[0] ?? 0, z: sq?.[1] ?? 0 } : sp || { x: 0, z: 0 }; });
    const k = busiestStart(keys, await askCrowds(config.netProvider, config.net, spots));
    saveStart(k);
    return k;
  })();
})();
let myLook = editor.getLook();
let daily = null; // daily check-in and missions (set up with the wallet)
const safety = new Safety(); // chat filter and block list
const recentLines = new Map(); // id -> their last chat lines, attached to a report
editor.dispose();
$('start-btn').disabled = true;
$('status').textContent = t('loading');

let map;
try {
  map = await mapPromise;
} catch (err) {
  $('status').textContent = t(err.code === 'noMap' ? 'error.noMap' : 'error.generic');
  visit.fail();
  throw err;
}

let nickname = filterText((cleanName($('nickname').value).trim() || t('start.defaultName')).slice(0, 16));
try {
  localStorage.setItem('mk.name', cleanName($('nickname').value).trim());
} catch { /* ignore */ }

// ---------- Renderer & scene ----------
const lowSpec = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4;
const canvas = $('scene');
// (Smooth edges on phones too: their chips do it almost for free, and the 1/4 size's small people need it.)
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lowSpec || matchMedia('(pointer: coarse)').matches, powerPreference: 'high-performance' }); // alpha: the K-POP café screen is a see-through hole
renderer.debug.checkShaderErrors = import.meta.env.DEV; // (checking waits for each new shader to finish compiling: ~2 s of stalls on a 600 m walk; errors show in development)
// iPhone Safari ignores user-scalable=no: stop pinch and double-tap zoom
// (fast taps on the fishing reel button zoomed the page in).
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
// Chrome with graphics acceleration turned off (or a GPU it has blocked)
// draws with a slow software renderer: say how to turn it back on.
const softwareGL = (() => {
  try {
    const gl = renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    return /swiftshader|llvmpipe|software|basic render/i.test(name) ? name : '';
  } catch { return ''; }
})();
if (softwareGL && !/[?&]debug\b/.test(location.search)) {
  setTimeout(() => showGpuHint(), 3000);
}
function showGpuHint() {
  const box = document.createElement('div');
  box.className = 'err-box gpu-hint';
  box.textContent = {
    ko: '🐢 그래픽 가속이 꺼져 있어 화면이 느리거나 안 보일 수 있어요. 크롬 설정 → 시스템 → "가능한 경우 그래픽 가속 사용"을 켜고 다시 시작해 주세요.',
    ja: '🐢 グラフィック アクセラレーションがオフです。Chrome の設定 → システム →「グラフィック アクセラレーションが使用可能な場合は使用する」をオンにして再起動してください。',
    zh: '🐢 图形加速已关闭，画面可能很慢或不显示。请在 Chrome 设置 → 系统 → 打开“使用图形加速功能”后重新启动。',
  }[getLanguage()] || '🐢 Graphics acceleration is off, so the game may be slow or blank. In Chrome, open Settings → System → turn on "Use graphics acceleration when available", then relaunch.';
  document.body.append(box);
  setTimeout(() => box.remove(), 20000);
}
// The graphics card can drop the page (driver reset, too many tabs): let it
// come back instead of leaving a blank screen.
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); reportProblem('graphics context lost — reload the page if it stays blank'); });
canvas.addEventListener('webglcontextrestored', () => { if (errBox) errBox.hidden = true; });
renderer.shadowMap.enabled = !lowSpec && !softwareGL;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = skipHiddenMatrices(new THREE.Scene()); // (hidden things are not re-placed every frame: core/visible-matrices.js)
setStreetScene(scene); // (people out here are drawn at PEOPLE_K: core/world-scale.js)
scene.background = new THREE.Color(COLORS.sky);
scene.fog = DEBUG_TOP ? null : new THREE.Fog(COLORS.sky, 140, 420);

const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 2000); // wide, behind-the-back view

const hemi = new THREE.HemisphereLight(0xfff4e0, 0xc9d6b8, 1.5);
const ambient = new THREE.AmbientLight(0xfff0e0, 0.9);
scene.add(hemi, ambient);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.5);
sun.position.set(60, 120, 40);
sun.castShadow = !lowSpec && !softwareGL;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 });
// Resolution, shadows and the frame rate, lowered when the frame rate drops or
// with Battery saver in Settings (core/graphics-quality.js).
// (mk.gfxLevel2: what mk.gfxLevel remembered was wrong for phones held at 30, until 2026-12-27.)
const onPhone = matchMedia('(pointer: coarse)').matches;
const gfx = createGraphicsQuality({ renderer, sun, capable: !lowSpec && !softwareGL, sharp: QUARTER && !softwareGL ? 1.75 : 1, phone: onPhone, rate: savedRate(onPhone), saver: savedSaver(), store: { get: () => localStorage.getItem('mk.gfxLevel2'), set: (v) => localStorage.setItem('mk.gfxLevel2', v) } });
sun.shadow.bias = -0.0005;
// Phones: 30 frames while standing still, 60 from the first touch or key.
for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(ev, () => gfx.active(), { passive: true, capture: true });
scene.add(sun, sun.target);

// Subway stations (region.json "subway.stations"): stair exits cut into the ground.
// In the order the trains run round them: one loop following the map (core/subway.js loopOrder).
const subwayStations = loopOrder((region.subway?.stations || []).filter((st) => st.exits?.length));
const allExits = subwayStations.flatMap((st) => st.exits);
// Sunken streams (map "streams", core/stream.js): on the street the channel is
// a wall that only bridges cross; down by the water you use streamCollision.
const streams = map.streams || [];
const streamWalls = streams.flatMap(streamStreetBlockers);
// Gyeongbokgung's fan dance (core/palace-show.js): an unseen ring round the
// dancers that you can't step inside, so the formation isn't broken (no
// fence in the way of the view; a note asks you to step back instead).
const palaceAt = (region.districts || []).find((d) => d.id === 'gyeongbokgung')?.offset;
const fanAt = palaceAt && [palaceAt[0] + FAN_AT[0], palaceAt[1] + FAN_AT[1]]; // the west lawn (the king walks round the east one)
const fanRing = fanAt ? [{ p: ringPoly(fanAt[0], fanAt[1], FAN_KEEP) }] : [];
if (QUARTER) quarterHeights(map.buildings);
const solidBuildings = map.buildings.filter((b) => !b.visit); // (homes open to visitors: their yard is walkable, the map lists their solid parts as blockers)
const collision = new CollisionMap(solidBuildings.concat(map.blockers || [], allExits.flatMap(blockersOf), streamWalls, fanRing)); // blockers: rivers, walls
// Bridges of the base map (core/districts.js decks): walkable over the river's blocker.
for (const d of map.decks || []) collision.addDeck(d);
const treeCollision = allExits.length || streams.length ? new CollisionMap(solidBuildings.concat(map.blockers || [], allExits.map((e) => footprintOf(e)), streamWalls)) : collision;
const streamCollision = new CollisionMap(streams.flatMap(streamLowBlockers));
const splitter = QUARTER ? await splitterPromise : null; // (game/split-mesh.js, used at the end of this file)
const storeData = [...((await storesPromise)?.stores || []), ...((await homesPromise)?.homes || [])];
if (!QUARTER) storeData.splice(0, storeData.length, ...storeData.filter((s) => !s.quarter)); // (doors only the new map has)
if (map.quarterShops) (await import('./game/quarter-map.js')).moveShops(storeData, map.quarterShops, map.quarterDoor, map.quarterLake);
const { bounds, obstacles: lawnObstacles, treeSpots, ginkgoSpots, treeCrowns } = buildWorld(map, scene, { shops: storeData.flatMap((st) => [placeOf(st, region.center, llToLocal), ...(st.doors || []).map((d) => d.at)]).filter(Boolean), lowSpec: lowSpec || !!softwareGL, collision: treeCollision, stairHoles: allExits.map(holeOf), holes: allExits.map(holeOf).concat(streams.flatMap(streamHoles), lakeHoles(map.landmarks)) }); // (a lake set below the ground: core/lakeshore.js)
// The city's parks and woods are painted a moment later: not part of the wait. (game/base-green.js)
setTimeout(() => import('./game/base-green.js').then(({ createBaseGreen }) => createBaseGreen({ region, fetchJson: fetchMapFile, map, scene, lowSpec: lowSpec || !!softwareGL })).catch(() => {}), 2500);
const streamModels = buildStreams(streams, scene);
const subwayEntrances = subwayStations.map((st) => new SubwayEntrances(scene, st));
renderer.localClippingEnabled = true; // the station's train stays inside the hall
// Palace gates, halls, statues (hand-made districts). Those marked "inner"
// (inside Jongmyo's wall) wait for the first visit (the enclosures below).
const landmarks = buildLandmarks(map.landmarks.filter((l) => !l.inner), scene);
// Children's Grand Park's zoo: a room you walk into (core/zoo-park.js, loaded
// on the first visit); what you do there is game/zoo-visit.js.
// The animals' calls when they move, louder the nearer (src/game/zoo-sounds.js).
const zooSounds = createZooSounds({
  get sfx() { return sfx; },
  listener: () => { const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); return me ? { x: me.root.position.x, z: me.root.position.z, rx: r.x, rz: r.z } : null; },
});
// The zoo's visit (game/zoo-visit.js) comes with the room builder
// (game/room-kit.js) and starts the first time the zoo's room is built; until
// then this stand-in answers for it.
const ZOO_IDLE = { zoo: null, camels: { state() {} }, peer() {}, welcome() {}, showLabels() {}, hideLabels() {}, tick() {}, action: () => null, more: () => [] };
let zooVisit = ZOO_IDLE;
const startZooVisit = () => (zooVisit = roomKit().createZooVisit(zooGame));
const zooGame = {
  get shop() { return shop; }, get wallet() { return wallet; }, get me() { return me; }, get myLabel() { return myLabel; },
  get riding() { return riding; }, get seated() { return seated; }, sounds: zooSounds, L, fmt, t,
  inZoo: () => mode === 'store' && !!interior?.zooPark,
  showBubble: (o, text, ms, kind) => showBubble(o, $('labels'), text, ms, kind),
  makeNpc: (name, look) => makeNpc($('labels'), name, look), randomLook,
  missionEvent: (type, target) => missionEvent(type, target), setRiding: (k) => setRiding(k),
  placeLabels, enterSeaHall: () => enterHaunted(SEA_STORE),
  sitDown: (s) => sitDown(s), standUp: () => standUp(), seatTaken: (x, z) => others.seatTaken?.(x, z),
};
const streetSeats = benchSeats(map.landmarks).concat(edgeSeats(streams)); // park benches (Seoul Forest) and the edge of the water down by a stream
// Product descriptions: at the first shop door (game/store-descs.js).
const storeDescs = createStoreDescs({ url: `${BASE}regions/${regionId}/store-descs.json`, stores: () => storeData });
const zoneData = (await zonesPromise)?.zones || [];
map.quarterDdp?.zones(zoneData); // (?scale=quarter: DDP's plaza, game/quarter-sites.js)
const goodsName = goodsNames(() => storeData); // (a carried thing's name in the language in use, the bag)
const perfumes = perfumeIndex(storeData); // perfume shops' bottles, by product id
perfumes.set(STINK_ID, { product: { id: STINK_ID, name: { get en() { return t('ginkgo.smell'); } } }, fx: STINK_FX, style: 'funny', icon: '🤢' }); // a squashed ginkgo nut's smell (game/ginkgo.js), worn like a scent
const storefronts = new Storefronts(scene, shownStores(storeData), map, region.center, collision);
// Empty shop lots get ad posters (region.json "adPosters" books a spot).
const adPosters = new AdPosters(scene, map.buildings, storeData, region.center, llToLocal, region.adPosters || {}, import.meta.env.BASE_URL || '/', region.storePosters || {});
const zones = new Zones(scene, zoneData, map, region.center, collision);
const roadGraph = new RoadGraph(map.roads.filter((r) => !r.base)); // (the base map's roads share no junctions with the streets: core/districts.js)
// Walking routes around walls: a grid of the 1.4 km round the walker
// (core/nav-window.js), built the first time a route is needed; to a farther
// place the grid leads round the walls to the streets that go there. 1.5 m cells: 2 m cells closed Bukchon's alleys.
const nav = createNavWindow((b) => {
  const g = new NavGrid(collision.polys.map((q) => q.p), map.roads, b, { r: PLAYER_R + 0.1, cell: 1.5, decks: map.decks || [] });
  g.hills(nanji.tops, nanji.ways, (x, z) => !collision.blocked(x, z, PLAYER_R));
  return g;
}, bounds);
const routePlanner = createRoutePlanner(nav, roadGraph);
function planRoute(ax, az, bx, bz) {
  const poly = interior?.forest ? interior.forest.route(ax, az, bx, bz) : routePlanner.plan(ax, az, bx, bz);
  if (poly.length < 2) poly.push([bx, bz]);
  return poly;
}
const routeLine = new RouteLine(scene);
routeLine.groundY = (x, z) => (interior?.forest ? interior.floorAt(x, z) + 0.16 : yardY(map.landmarks, x, z)); // (in Seoul Forest: over its boardwalks)
// Itaewon's Gyeongnidan-gil is on a hill (district meta "hill"): how high the
// ground is there (core/hill-ground.js). Its slope, streets and neighbours
// load when you first come near (game/gyeongnidan-near.js).
const hillDistrict = (map.meta?.districts || []).find((d) => d.hill);
const slopeY = hillDistrict ? hillGround(hillDistrict.hill, hillDistrict.offset) : () => 0;
const gyeongnidan = createGyeongnidanNear({ district: hillDistrict, scene, labels: $('labels'), roadGraph, roads: map.roads, groundY: slopeY, randomLook });
// Naksan, with the city wall on its ridge (district meta "ridge",
// core/ridge-ground.js); its ground, wall and walkers load when you come near (game/naksan-near.js).
const ridgeDistrict = (map.meta?.districts || []).find((d) => d.ridge);
const naksanY = ridgeDistrict ? ridgeGround(ridgeDistrict.ridge, ridgeDistrict.offset) : () => 0;
const naksan = createNaksanNear({ district: ridgeDistrict, scene, labels: $('labels'), roadGraph, roads: map.roads, buildings: map.buildings, groundY: naksanY, randomLook });
// Euljiro 3-ga's neon alley: its signs, wires and people load when you come near (game/neon-alley-near.js).
const neonAlley = createNeonAlleyNear({ scene, labels: $('labels'), roadGraph, randomLook });
const cityHall = createCityHallNear({ scene, labels: $('labels'), areas: map.areas, landmarks: map.landmarks, randomLook, text: t, openNames: () => emblemUi.show() }); // (the people on Seoul Plaza's lawn: game/city-hall.js)
// Inwangsan and Bugaksan, with the city wall on their crest (the Gyeongbokgung map's
// `northwall` landmark, core/north-ground.js); the hills load when you come near (game/north-wall-near.js).
const northY = northGround(map.landmarks);
const northWall = createNorthWallNear({ landmarks: map.landmarks, scene, y: northY });
// Passers-by: two strolling around each meeting zone.
// The Namsan trail: a way up through the hill's blocker, at its height (game/namsan-walk.js).
const hanBridges = createHanBridges({ scene, bridges: map.bridges }); // the Han's bridges, up off the water (core/han-bridges.js)
const hanParkGround = { y: () => 0 }; // a Han River park's paving and pier (game/han-parks.js groundY, once it's made below)
const drawnFloor = createDrawnFloor(scene); // feet on what is drawn (game/drawn-floor.js)
const namsanWalk = createNamsanWalk({ landmarks: map.landmarks, collision, scene, roads: map.roads, buildings: map.buildings, seats: streetSeats });
// Haneul Park's hill and the Nanji Campground (game/nanji-walk.js): the ways up are decks, the fields and tents load near.
const nanji = createNanjiWalk({ landmarks: map.landmarks, collision, scene, seats: streetSeats, lowSpec });
// Dalmaji Park's hill by Oksu Station (game/oksu-walk.js): the ways up are decks, the woods and railings load near.
const oksu = createOksuWalk({ landmarks: map.landmarks, collision, scene, lowSpec });
// Bukhansan's Baegundae course (game/bukhansan-walk.js): the way up is decks, the mountain loads near, the top opens a painted view.
const bukhan = createBukhansanWalk({ landmarks: map.landmarks, collision, scene, seats: streetSeats, lowSpec, text: (k, v) => t(k, v), lang: () => getLanguage(), busy: () => spaceBusy() , toast: (m, ms) => shop.toast(m, ms), riding: () => riding, getOff: () => setRiding(false), daylight: () => 1 - darkness(), sfx: () => sfx, weather: () => weather });
// Seoul National Cemetery (game/hyeonchungwon-walk.js): a place of remembrance; its roads, court and lawn are decks, the rest loads near.
const hyeonchungwon = createHyeonchungwonWalk({ landmarks: map.landmarks, collision, scene, lowSpec, toast: (m) => shop.toast(m), text: () => t('hyeonchung.note'), busy: () => spaceBusy(), sky: () => ({ dark: darkness(), wet: WET.has(weather.kind) }), music: () => music, riding: () => riding, getOff: () => setRiding(false), noRide: () => t('hyeonchung.noRide') });
// Mokdong Ice Rink and the stadiums beside it: what they look like loads near (game/mokdong-near.js).
const mokdong = createMokdongNear({ landmarks: map.landmarks, scene });
// Gimpo Airport: the roof deck you walk on (first download); the terminals, runways and planes load near (game/gimpo-walk.js).
const gimpo = createGimpoWalk({ landmarks: map.landmarks, collision, scene, lowSpec, randomLook });
// The Namsan cable car, ridden outdoors from the lower station's door up to the summit plaza (game/namsan-cable.js).
const namsanCable = createNamsanCable({
  get me() { return me; }, get mode() { return mode; }, get wallet() { return wallet; }, get shop() { return shop; },
  t, L, fmt, missionEvent: (k, id) => missionEvent(k, id), resend: () => { sendTimer = 0; }, clearAction: () => { action = STALE; },
  get cam() { return cam; }, camera, get look() { return myLook; }, get others() { return others; }, get weather() { return weather; }, get snow() { return snowUniform.value; },
  loadView: () => Promise.all([import('./game/cable-view.js'), fetch(BASE + 'cable-view.json').then((r) => r.json())]).then(([m, data]) => { const v = m.createCableView(data, { lowSpec }); return renderer.compileAsync(v.scene, v.camera).then(() => v); }),
}, { landmarks: map.landmarks, low: storefronts.get('namsan-sky-cable')?.door, top: namsanWalk.station, topOut: namsanWalk.stationOut });
const npcs = new StreetNpcs(scene, $('labels'), roadGraph, zones.items.map((z) => ({ id: z.zone.id, names: z.zone.npc, n: z.zone.npcs, x: z.x, z: z.z })), undefined, { zoneLines: true, groundY: (x, z) => drawnFloor.y(x, z, FEET + (slopeY(x, z) || namsanWalk.y(x, z) || naksanY(x, z) || northY(x, z) || nanji.y(x, z) || oksu.y(x, z) || hyeonchungwon.y(x, z) || bukhan.y(x, z) || gimpo.y(x, z) || hanBridges.y(x, z))) });
// Busking zones (region.json "busking"), e.g. Hongdae Walking Street: a singer, K-pop dancers, a crowd, a song.
// Gyeongbokgung performances: the fan dance and the king on the lawns either side of the courts, and
// the Bukcheong lion dance on the square in front of Gwanghwamun
// (core/palace-show.js, core/bukcheong.js).
// The performers download when you come within PALACE_LOAD m of the palace
// (loadPalaceShow, from the frame loop).
let palaceShow = null, palaceShowAsked = false;
const PALACE_LOAD = 700;
const makePalaceShow = (PalaceShow) => new PalaceShow(scene, {
  fan: fanAt,
  procession: palaceAt, // the king's walk round the east lawn (ROYAL_ROUTE)
  visitors: palaceAt, // visitors about the courts (PALACE_VISITORS)
  mask: [palaceAt[0] + 8, palaceAt[1] + 42], // the lion dance ring, on the square before King Sejong's statue
  rope: [palaceAt[0] - 18, palaceAt[1] + 46], // the tightrope beside it
  guards: [[palaceAt[0] - 6.5, palaceAt[1] + 6, 0], [palaceAt[0] + 6.5, palaceAt[1] + 6, 0]], // either side of Gwanghwamun's arches
  inside: () => !!enclosures.find((e) => e.id === 'gyeongbokgung')?.inside, // (from outside the wall the fan dance and the king are not drawn)
  layer: $('labels'),
});
function loadPalaceShow(p) {
  if (!palaceAt || palaceShowAsked || Math.hypot(p.x - palaceAt[0], p.z - palaceAt[1]) > PALACE_LOAD) return;
  palaceShowAsked = true;
  import('./core/palace-show.js').then(({ PalaceShow }) => {
    const before = new Set(scene.children);
    palaceShow = makePalaceShow(PalaceShow);
    if (palaceShow.rope?.rig) farCull.add(palaceShow.rope.rig);
    const added = { children: scene.children.filter((o) => !before.has(o)) };
    for (const e of enclosures) e.collect([added]); // (its visitors inside the wall hide from outside it, as at start)
  }, () => { palaceShowAsked = false; });
}
// A pungmul troupe of 19 on Olympic Park's Peace Plaza, between the Peace
// Gate and the skate park (core/pungmul.js). No fence: you can walk in among them.
const olympicAt = (region.districts || []).find((d) => d.id === 'olympic-park')?.offset;
const pungmul = olympicAt ? new PungmulTroupe(scene, map.quarterTroupe || [olympicAt[0] + PLAZA_SPOT[0], olympicAt[1] + PLAZA_SPOT[1]], { lowSpec: lowSpec || !!softwareGL, k: PEOPLE_K }) : null;
// Stamp tour (data/stamps.js): a stamp stand at each place. A stand beside a
// shop only appears once that shop is on the map.
const tourStamps = availableStamps(map.quarterLake ? map.quarterDdp.stamps(map.quarterLake.stamps(STAMPS)) : STAMPS, (id) => !!storefronts.get(id));
const stampStands = new StampStands(scene, tourStamps, (id) => storefronts.get(id), (x, z, r) => collision.blocked(x, z, r), (x, z) => yardY(map.landmarks, x, z)); // (a stand by a shop moves off a wall; up on the cathedral's yard)
const busking = new BuskingZones(scene, $('labels'), region.busking || [], { findFreeSpot, showBubble });

// The main square (the first meeting zone): a guide who hands out errands
// that end back here (광장 미션), and a big screen (전광판) for ads.
const quests = new SquareQuests();
if (quests.active?.kind === 'visit' && placeClosed(quests.active.target)) quests.drop(); // a saved errand to a place closed for now
const square = zones.items[0] || null;
let squareNpc = null, billboard = null;
// New players start where they picked (region.json spawn.starts; Seongsu Square
// unless they picked another), next to a welcome guide in the same
// costume: the first thing they see is what they came for. The welcome high
// five and the first errand (a trip that fits the start) happen there; the
// guide hands out errands like any other after. (A start marked "square"
// stands beside the square guide instead, with no welcome guide.)
const firstStop = await startChoice.then((k) => { const sp = k && startSpot(region, k); return sp && !sp.square ? sp : null; });
let welcomeNpc = null;
// Street things that FarCull (below) hides past the fog, besides the ones it
// lists itself: wall screens, the square's billboard and boards, hiring posters.
const farExtras = [];
// Big screens on building walls (region.json "screens").
const wallScreens = [];
const screenView = new THREE.Frustum(), screenViewM = new THREE.Matrix4(); // (which big screens are on camera)
for (const sc of region.screens || []) {
  if (sc.until && Date.now() >= Date.parse(sc.until)) continue; // (a screen put up for a while)
  if (sc.quarter && !QUARTER) continue; // (its wall is on the 1/4 map only)
  const near = wallNear(map.buildings, sc.at[0], sc.at[1], sc.wall);
  if (!near || near.d > 6) continue; // its building is gone: no screen in the air
  const { x, z, w, h, y } = screenSpot(near, sc); // inside the wall's ends, under the roof
  const wall = { ...near, x, z };
  const ws = new WallScreen({ w, h, image: sc.image ? (import.meta.env.BASE_URL || '/') + sc.image : null, city: sc.city, text: sc.text, wave: sc.wave, roof: sc.roof, px: lowSpec || softwareGL ? 512 : 1024 });
  ws.mount(wall, y, h);
  scene.add(ws.root);
  farExtras.push(ws.root);
  wallScreens.push(ws);
  ws.ad = sc.ad;
  ws.top = y + h; // (game/ad-look.js)
}
if (square) {
  const face = (x, z) => Math.atan2(square.x - x, square.z - z);
  const mascotGuide = (x, z, ry, name = t('quest.guide')) => {
    const npc = makeNpc($('labels'), '❗ ' + name);
    npc.ch.setMascot(makeMascotHead()); // a big plush animal head: easy to spot (it stands still: dancing kept phones busy, Yozi 2026-11-10)
    npc.tag.classList.add('square-guide');
    npc.labelY = 1.95; // above the costume head
    npc.ch.root.position.set(x, 0, z);
    npc.ch.root.rotation.y = ry;
    scene.add(npc.ch.root);
    return npc;
  };
  const [gx, gz] = findFreeSpot(square.x + 2.4, square.z + 1.6);
  squareNpc = mascotGuide(gx, gz, face(gx, gz));
  if (firstStop) { // a few steps ahead of where new players stand, a little to the side, facing them
    const fx = Math.sin(firstStop.ry), fz = Math.cos(firstStop.ry);
    const [wx, wz] = findFreeSpot(firstStop.x + fx * 2.4 + fz * 0.9, firstStop.z + fz * 2.4 - fx * 0.9);
    welcomeNpc = mascotGuide(wx, wz, Math.atan2(firstStop.x - wx, firstStop.z - wz), t('quest.welcomeGuide'));
  }
  const lang = getLanguage();
  billboard = new Billboard(shownStores(storeData).filter((s) => s.category !== 'home').map((s) => ({
    title: s.name.ko, sub: localName(s.tagline || {}, lang), bg: s.colors.sign, tag: t('quest.adTag'),
  })), { label: '게임 관련 및 기타 문의', icon: '📷', handle: 'Instagram @hyojae.t' }, lowSpec ? 512 : 1024);
  // Raised decks (the station) you can walk under, but a tall screen can't
  // stand there.
  const overhead = new CollisionMap(map.buildings.filter((b) => b.m > 2).map((b) => ({ ...b, m: 0 })));
  // Find a spot where the whole screen (9.5 m wide) stands clear of
  // buildings, facing the square: nearest first, starting from the old spot.
  const fits = (x, z, ry) => {
    const ax = Math.cos(ry), az = -Math.sin(ry); // along the screen
    const nx = Math.sin(ry), nz = Math.cos(ry); // its facing
    for (let u0 = -5.4; u0 <= 5.4; u0 += 0.6) for (const v0 of [-0.8, 0.8]) {
      const u = u0 * PEOPLE_K, v = v0 * PEOPLE_K, px = x + ax * u + nx * v, pz = z + az * u + nz * v;
      if (collision.blocked(px, pz, 0.3) || overhead.blocked(px, pz, 0.8) || onAnyRoad(map.roads, px, pz, 0.5)) return false; // (never out on the road: Yozi 2026-12-06)
    }
    return true;
  };
  // A spot named in zones.json ("billboard": [x, z]) comes first, if it fits.
  const named = square.zone.billboard;
  let spot = named && fits(named[0], named[1], face(named[0], named[1])) ? [named[0], named[1]] : null;
  // Else: at the far (north) end of the paved square, on its long axis,
  // facing down the whole square, so everyone arriving sees it.
  const pv0 = square.zone.pave;
  if (pv0 && !spot) {
    const ax = Math.sin(pv0.ry || 0), az = Math.cos(pv0.ry || 0);
    for (let d = pv0.l / 2 - 5; d > 8 && !spot; d -= 1.5) {
      const x = square.x - ax * d, z = square.z - az * d;
      if (fits(x, z, face(x, z))) spot = [x, z];
    }
  }
  if (!spot) for (const r of [9, 11, 13, 15, 18, 22]) {
    for (let k = 0; k < 32 && !spot; k++) {
      const a = Math.atan2(-7, -7) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 16);
      const x = square.x + Math.sin(a) * r, z = square.z + Math.cos(a) * r;
      if (fits(x, z, face(x, z))) spot = [x, z];
    }
    if (spot) break;
  }
  const [bx, bz] = spot || findFreeSpot(square.x - 7, square.z - 7);
  billboard.root.position.set(bx, 0, bz);
  billboard.root.rotation.y = face(bx, bz);
  scene.add(billboard.root);
  farExtras.push(billboard.root);
  // Paving blocks (보도블럭) on the square, under the roads.
  const pc = document.createElement('canvas');
  pc.width = pc.height = 256;
  const pg = pc.getContext('2d');
  pg.fillStyle = '#b9b1a4'; pg.fillRect(0, 0, 256, 256); // joints
  const tones = ['#ddd5c7', '#d3cabb', '#e4ddd0', '#cfc6b6', '#d8cfc0'];
  for (let row = 0; row < 8; row++) for (let col = -1; col < 5; col++) {
    const x = col * 64 + (row % 2) * 32, y = row * 32;
    pg.fillStyle = tones[(row * 7 + col * 3 + 15) % tones.length];
    pg.fillRect(x + 2, y + 2, 60, 28);
  }
  const pt = new THREE.CanvasTexture(pc);
  pt.colorSpace = THREE.SRGBColorSpace;
  pt.wrapS = pt.wrapT = THREE.RepeatWrapping;
  // The square's own shape (zones.json "pave": a rounded rectangle w x l,
  // turned ry), or a circle.
  const pv = square.zone.pave;
  let paveGeo;
  if (pv) {
    const hw = pv.w / 2, hl = pv.l / 2, cr = Math.min(6, hw / 2);
    const sh = new THREE.Shape();
    sh.moveTo(-hw + cr, -hl);
    sh.lineTo(hw - cr, -hl); sh.quadraticCurveTo(hw, -hl, hw, -hl + cr);
    sh.lineTo(hw, hl - cr); sh.quadraticCurveTo(hw, hl, hw - cr, hl);
    sh.lineTo(-hw + cr, hl); sh.quadraticCurveTo(-hw, hl, -hw, hl - cr);
    sh.lineTo(-hw, -hl + cr); sh.quadraticCurveTo(-hw, -hl, -hw + cr, -hl);
    paveGeo = new THREE.ShapeGeometry(sh, 6).rotateX(-Math.PI / 2);
    pt.repeat.set(0.5 / PEOPLE_K, 0.5 / PEOPLE_K); // ShapeGeometry UVs are in metres: a block is about 0.4 m
  } else {
    const PAVE_R = 24;
    paveGeo = new THREE.CircleGeometry(PAVE_R, 48).rotateX(-Math.PI / 2);
    pt.repeat.set(PAVE_R / 2 / PEOPLE_K, PAVE_R / 2 / PEOPLE_K);
  }
  const pave = new THREE.Mesh(paveGeo, new THREE.MeshLambertMaterial({ map: pt }));
  pave.position.set(square.x, 0.016, square.z);
  if (pv) pave.rotation.y = pv.ry || 0;
  pave.receiveShadow = true;
  scene.add(pave);
}
// Notice boards at one end of the square, facing it: free board, inquiries,
// and the update board (with a NEW tag while unread). They stand either side
// of the middle, clear of the walkway to Café Street and of the buildings
// (core/notice-board-spots.js). The same three stand in a row at the other
// big meeting places (zones.json "boards").
const noticeBoards = [];
const newsTags = [];
{
  const sets = [
    ...(square ? [noticeBoardSpots(square, (x, z, r) => collision.blocked(x, z, r))] : []),
    ...zones.items.filter((i) => i.zone.boards).map((i) => boardRowSpots(i.zone.boards, QUARTER ? (x, z, r) => collision.blocked(x, z, r) : null)),
  ];
  const titles = { news: '📢 업데이트 소식', free: BOARD_TEXT.free.ko, ask: BOARD_TEXT.ask.ko, rank: '🏆 주간 랭킹' }; // signs in Korean, like the shop signs
  for (const { board, x, z, ry, ux, uz } of sets.flat()) {
    const color = { news: '#e0a020', free: '#2f6fd6', ask: '#d8452f', rank: '#c9961a' }[board];
    const m = makeNoticeBoard(titles[board], color);
    if (board === 'news') { const tag = makeNewTag(); tag.position.set(0, 3.75, 0.1); tag.visible = false; m.add(tag); newsTags.push(tag); }
    m.position.set(x, 0, z);
    m.rotation.y = ry;
    m.scale.setScalar(PEOPLE_K);
    scene.add(m);
    farExtras.push(m);
    noticeBoards.push({ board, x: ux, z: uz }); // stand in front of it
  }
}

// ---------- Player ----------
function latLonToLocal(lat, lon) {
  return llToLocal(region.center, lat, lon);
}

function findFreeSpot(x, z) {
  if (!collision.blocked(x, z, 0.6)) return [x, z];
  for (let r = 2; r < 80; r += 2) {
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      const px = x + Math.cos(ang) * r, pz = z + Math.sin(ang) * r;
      if (!collision.blocked(px, pz, 0.6)) return [px, pz];
    }
  }
  return [x, z];
}

const myId = crypto.randomUUID?.() || String(Math.random()).slice(2);
let me = createCharacter(myLook);
const seatFit = createSeatFit({ under: SIT_UNDER, knee: SIT_KNEE }); // sitting on a seat's real top (game/seat-fit.js)
scene.add(me.root);
// Spawn on the street closest to the configured spawn point.
let spawnDir = null;
function nearestRoadPoint(x, z) {
  let best = [x, z], bestD = Infinity;
  for (const r of map.roads) {
    for (let i = 0; i < r.p.length - 1; i++) {
      const [x1, z1] = r.p[i], [x2, z2] = r.p[i + 1];
      const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1;
      const tt = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2));
      const px = x1 + dx * tt, pz = z1 + dz * tt;
      const d = (px - x) ** 2 + (pz - z) ** 2;
      if (d < bestD) { bestD = d; best = [px, pz]; spawnDir = Math.atan2(dx, dz); }
    }
  }
  return best;
}
const [rx, rz] = nearestRoadPoint(...latLonToLocal(region.spawn.lat, region.spawn.lon));
// Small random offset so players arriving together don't stack up.
const [sx, sz] = findFreeSpot(rx + (Math.random() - 0.5) * 4, rz + (Math.random() - 0.5) * 4);
me.root.position.set(sx, 0, sz);
// heading: compass degrees (0 = north). Character faces +z at rotation 0.
const startHeading = ((region.spawn.heading ?? 0) * Math.PI) / 180;
me.root.rotation.y = Math.PI - startHeading;
// Face along the street (whichever direction is closer to the configured heading).
if (spawnDir !== null) {
  const alt = spawnDir + Math.PI;
  const diff = (a) => Math.abs(Math.atan2(Math.sin(a - me.root.rotation.y), Math.cos(a - me.root.rotation.y)));
  me.root.rotation.y = diff(spawnDir) < diff(alt) ? spawnDir : alt;
}
// Optional: start in front of a store (e.g. the café meeting spot), facing it.
const spawnStore = region.spawn.nearStore && storefronts.get(region.spawn.nearStore);
if (spawnStore) {
  const { door, group } = spawnStore;
  const ox = Math.sin(group.rotation.y), oz = Math.cos(group.rotation.y); // out of the shop front
  const [fx, fz] = findFreeSpot(door.x + ox * 2.5 + (Math.random() - 0.5), door.z + oz * 2.5 + (Math.random() - 0.5));
  me.root.position.set(fx, 0, fz);
  // Face along the street, the shop on one side, turned slightly towards it.
  // Pick the direction with open space behind us so the camera fits.
  const room = (ry) => {
    let d = 0;
    while (d < 12 && !collision.blocked(fx - Math.sin(ry) * (d + 0.5), fz - Math.cos(ry) * (d + 0.5), 0.3)) d += 0.5;
    return d;
  };
  const along = [group.rotation.y + Math.PI / 2, group.rotation.y - Math.PI / 2];
  const pick = room(along[0]) >= room(along[1]) ? 0 : 1;
  me.root.rotation.y = along[pick] + (pick ? -1 : 1) * 0.5; // ~30° towards the shop
}

// First minute for new players: start next to the welcome guide in Bukchon
// (or the square guide, in a region without a first stop), high-five them,
// get the first mission, then the info centre is suggested (or just
// explore). 0: high five · 1: getting the mission · 2+: done.
const ONBOARD_KEY = 'mk.onboard';
const ONBOARD_REWARD = 20000; // won, for the welcome high five (supabase/020_rewards.sql 'quest')
let onboard = (() => {
  try {
    const v = localStorage.getItem(ONBOARD_KEY);
    if (v != null) return Number(v) || 0;
    return loadLastSpot() ? 2 : 0; // players from before this: skip it
  } catch { return 2; }
})();
// New players start where they picked (Seongsu Square if not), facing the welcome guide with the square
// behind them (until the welcome is done: a refresh in the middle of it too).
// Everyone else without a saved spot to come back to starts on the main
// square, next to the guide, not in front of the subway exit and the café:
// there the first thing you did was walk into a shop door. (A usable saved
// spot moves returning players back where they left off, just below.)
if (onboard < 2 && welcomeNpc) {
  const g = welcomeNpc.ch.root;
  const [ox, oz] = findFreeSpot(firstStop.x + (Math.random() - 0.5), firstStop.z + (Math.random() - 0.5));
  me.root.position.set(ox, 0, oz);
  me.root.rotation.y = Math.atan2(g.position.x - ox, g.position.z - oz);
} else if (squareNpc) { // stand next to the guide, facing them
  const g = squareNpc.ch.root;
  // Beside them (not between them and the square's sign post), so the
  // camera behind us sees the guide clearly.
  const sx2 = Math.cos(g.rotation.y), sz2 = -Math.sin(g.rotation.y);
  const [ox, oz] = findFreeSpot(g.position.x + sx2 * 2.2, g.position.z + sz2 * 2.2);
  me.root.position.set(ox, 0, oz);
  me.root.rotation.y = Math.atan2(g.position.x - ox, g.position.z - oz);
}
function setOnboard(n) {
  onboard = n;
  try { localStorage.setItem(ONBOARD_KEY, String(n)); } catch { /* storage blocked */ }
}
function onboardHi5(npc = squareNpc) {
  setOnboard(1);
  $('info-hint').hidden = true;
  me.play('wave');
  npc.ch.wave();
  showBubble(myLabel, $('labels'), '🙌');
  sfx.pop?.();
  wallet.add(ONBOARD_REWARD, { k: 'ledger.quest' }, { r: 'quest', once: 'onboard:hi5' });
  refreshWallet();
  shop.toast(fmt(L(ONBOARD_TEXT.done), { n: ONBOARD_REWARD }));
  action = STALE;
  quests.beginStarter(); // then the first path: errands near the square that each teach one thing
  // A first look at the map, ride and bag buttons (game/button-tour.js,
  // once per device), then the guide carries on.
  setTimeout(() => {
    import('./game/button-tour.js').then(({ runButtonTour }) => runButtonTour({ t }))
      .catch(() => {}).then(next);
  }, 900);
  // First the guide recommends the info centre, then gives the first mission.
  function next() { setTimeout(() => {
    say(npc, $('labels'), ['미션 전에 안내센터에 꼭 들러 보세요!', 'misyeon jeone annaesenteoe kkok deulleo boseyo!', L(ONBOARD_TEXT.infoTip)]);
  }, 1100);
  setTimeout(() => {
    talkToGuide(npc); // the first mission
    setOnboard(2);
    // Then: the info centre, or explore on your own. After the guide's tip
    // for the first errand (5.2 s, shown for 9 s), so the card doesn't hide it.
    setTimeout(() => { if (mode === 'street' && !guide && $('info-hint').hidden) showInfoHint($('info-hint'), { onGo: () => guideToPlace({ store: nearestStore((st) => st.workshop === 'info') || 'info-center' }) }); }, 15000);
  }, 5600); }
}

// Come back where you left off last time, if that spot is still open.
const spotBoxes = districtBoxes(map);
// A spot we can't come back to: inside something (a duck boat on the river,
// a wall) or out in the empty land between districts (e.g. a spot saved
// before a district moved to its real place, scripts/place-districts.mjs).
// Such spots aren't saved either, so a refresh keeps the last good one.
const spotMap = { boxes: spotBoxes, areas: map.areas, onRoad: (x, z) => onAnyRoad(map.roads, x, z, 0) };
const spotBad = (x, z) => collision.blocked(x, z, 0.4) || !onMap(x, z, spotMap);
if (onboard >= 2) {
  const last = spotForSize(loadLastSpot(), map.roads);
  if (usableSpot(last, bounds, spotBad)) {
    me.root.position.set(last.x, 0, last.z);
    me.root.rotation.y = last.ry;
    // A save from before districts were remembered: name it now.
    if (!lastPlace && spotBoxes.length) {
      lastPlace = districtAt(spotBoxes, last.x, last.z);
      saveLastPlace(lastPlace);
      refreshStartText();
    }
  }
}
let tabParked = false; // another tab of this browser took over (see claimTab)
let lastSpotTimer = 3;
const rememberSpot = () => {
  if (tabParked) return; // the newer tab owns the saved spot now
  try {
    if (!outdoors()) return;
    const [x, z] = myWorldSpot(); // (an open-air park: its spot on the street)
    if (spotBad(x, z)) return; // keep the last spot we can come back to
    saveLastSpot(x, z, me.root.rotation.y);
    if (spotBoxes.length) saveLastPlace(districtAt(spotBoxes, x, z));
  } catch { /* still starting up */ }
};
document.addEventListener('visibilitychange', () => { if (document.hidden) rememberSpot(); });
addEventListener('pagehide', rememberSpot);

const cam = { yaw: me.root.rotation.y + Math.PI, pitch: 0.42, dist: savedStreetDist() };
if (onboard === 0 && !welcomeNpc && squareNpc) cam.yaw += 0.75; // first minute: the guide in view, beside us
const camZoom = createCamZoom(cam);
let camHoriz = 8; // current camera distance (shortened near walls)
let camOutWait = 0; // seconds before the camera may move back out after a wall
let camSqueezed = false; // a wall behind you, or one a moment ago
let camUp = 0; // how much higher it stands for a wall close behind (game/alley-cam.js)
let manualCamT = 0; // seconds since the player last dragged the view, counted down (walking then goes by the new view)
// The camera turns only when the player turns it (and on the amusement
// park's rides). Walking, going through doors, sitting, events and the
// guide all leave it as it is: a view that moves by itself loses people.
let doorCam = null; // the street camera when we went in through a door, put back on the way out
const PLAYER_R = 0.35;
// My body's radius where I am: smaller on the street when people are (core/world-scale.js).
const myR = () => (activeCollision === collision ? PLAYER_R * PEOPLE_K : PLAYER_R);
// Street speeds are a bit faster than real life so the area feels compact;
// shops are small rooms, so walking there stays slower.
const WALK = ON_FOOT.walk / PACE_K, RUN = ON_FOOT.run / PACE_K; // (PACE_K comes back in where you move)
const gymLog = new GymLog(); // workouts make walking and running a touch faster (max +3%)
const BIKE = BIKE_BASIC * BIKE_K; // the basic bike (and the tandem): faster than running, no stamina
const CAR = 26; // car: big roads only
const MOTO = 24; // motorbike (from a developer code)
// My bikes (core/bike-garage.js): faster models from the bike shop; they wear out slowly.
const garage = new Garage();
const gear = createGear(); // 1, 2 or 3 on the street (core/bike-gear.js)
const gearK = () => (mode === 'street' && (riding === 1 || riding === 2) && !inSkate ? gear.k : 1);
const isCar = (k) => k === 4 || k === 6 || k === CART; // sports car, limousine, the zoo's cart
let inSkate = false; // in the skate park (rides slow down there; see skateTick)
const skater = new Skater();
let skateY = 0; // ground (or air) height in the skate park
let skateTk = null; // { code, at }: the last trick, sent to others for a moment
const rideSpeed = () => (riding === CART ? CART_SPEED : isCar(riding) ? CAR : riding === 5 ? MOTO : riding === 1 ? (inSkate ? Math.min(PARK_SPEED * PEOPLE_K, garage.speed()) : garage.speed() * BIKE_K * gearK()) : BIKE * gearK());
const STORE_WALK = 4.2, STORE_RUN = 7;
// Steady walk (a setting, PC and phone): a pace between walking and running
// that never turns into a run, however long you keep moving. No stamina used;
// the gym boost still applies on top, as with walking.
const STEADY = ON_FOOT.steady / PACE_K, STORE_STEADY = 5.6;
const WALK_ANIM = 0.54; // (as ever: the walk's legs, not the run's)
const STEADY_ANIM = 0.52; // speed01 for the steady pace: stays on the walk animation
const STEADY_KEY = 'mk.steadyWalk';
let steadyWalk = false;
try { steadyWalk = localStorage.getItem(STEADY_KEY) === '1'; } catch { /* ignore */ }

const myTag = document.createElement('div');
myTag.className = 'nametag me';
styleMyTag(myLook);
$('labels').appendChild(myTag);
myTag.onclick = () => weeklyTitles.openTag(); // 🏅 tap my own name tag to put on a title (game/weekly-titles.js)
const myLabel = { tag: myTag, bubble: null };
weeklyTitles.start(); // (my title: still mine this week?)

// ---------- HUD ----------
const input = new Input(canvas, $('joystick'));
$('hud').hidden = false;
$('start').hidden = true;
// The browser's own bars take the tab bar's cream from here on, not the start
// screen's pink (Yozi 2026-12-20: Safari tints its bars from the page).
document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#fffaf0');
document.documentElement.style.background = document.body.style.background = '#fffaf0';
// The world is up: loading is done. A minute of visible play is the last
// funnel step.
visit.reach(STAGE.LOADED);
{
  let seen = 0;
  const minute = setInterval(() => {
    if (document.hidden) return;
    if (++seen >= 60) { visit.reach(STAGE.MINUTE); clearInterval(minute); }
  }, 1000);
}
$('joystick').hidden = !input.isTouch;
// Settings sheet: music, sign translation and language live here.
$('settings-btn').onclick = () => { $('settings-panel').hidden = false; };
$('settings-close').onclick = () => { $('settings-panel').hidden = true; };
// Two pages: the main one, and "Game settings" (controls, camera, screen).
// The ✕ stays at the top right however far the page scrolls.
{
  const view = (game) => {
    $('settings-game').hidden = !game;
    $('settings-main').hidden = game;
    $('settings-panel').querySelector('.panel').scrollTop = 0;
  };
  $('settings-btn').addEventListener('click', () => view(false));
  $('game-settings-btn').onclick = () => view(true);
  $('settings-back').onclick = () => view(false);
  $('settings-x').onclick = () => { $('settings-panel').hidden = true; };
}
// "Support the creator" (Buy Me a Coffee link). Hidden until a URL is set in config.
if (/^https:\/\//.test(config.supportUrl)) {
  $('support-link').href = config.supportUrl;
  $('support-link').hidden = false;
}
$('settings-panel').onclick = (e) => {
  if (e.target.id === 'settings-panel') $('settings-panel').hidden = true;
};
// Update board: the notices, newest first, with a dot until the latest is seen.
const NEWS_SEEN = 'mk.newsSeen';
const newsSeen = () => { try { return localStorage.getItem(NEWS_SEEN); } catch { return null; } };
// The notices themselves (data/updates.js) download just after the game
// starts, not before "Next" works: only the dot needs them on the street.
let updates = null;
let updatesLoading = null;
const loadUpdates = () => (updatesLoading ??= import('./data/updates.js').then((m) => (updates = m), (e) => { updatesLoading = null; throw e; }));
const refreshNewsDot = () => {
  if (!updates) { loadUpdates().then(refreshNewsDot, () => {}); return; }
  const on = updates.hasNew(newsSeen());
  $('news-dot').hidden = !on; // a pulsing NEW badge on the row
  $('settings-dot').hidden = !on;
  $('settings-btn').classList.toggle('has-news', on);
  for (const tag of newsTags) tag.visible = on; // over the update boards
};
const renderNews = () => {
  const lang = getLanguage();
  const fresh = updates.newCount(newsSeen()); // notices not seen yet get a NEW badge
  $('news-list').replaceChildren(...updates.UPDATES.map((u, i) => {
    const { title, items } = updates.updateText(u, lang);
    const card = document.createElement('article');
    card.className = 'news-item' + (i < fresh ? ' fresh' : '');
    const when = document.createElement('div');
    when.className = 'news-when';
    when.textContent = u.at;
    if (i < fresh) { const b = document.createElement('b'); b.className = 'news-new'; b.textContent = 'NEW'; when.append(b); }
    const h = document.createElement('h3');
    h.textContent = title;
    const ul = document.createElement('ul');
    if (items.length === 1) ul.className = 'single'; // one message: no bullet
    for (const it of items) { const li = document.createElement('li'); li.textContent = it; ul.append(li); }
    card.append(when, h, ul);
    return card;
  }));
};
async function openNews() {
  $('settings-panel').hidden = true;
  try { await loadUpdates(); } catch { return; } // (offline for a moment: the next tap tries again)
  renderNews();
  $('news-panel').hidden = false;
  try { if (updates.UPDATES[0]) localStorage.setItem(NEWS_SEEN, updates.UPDATES[0].id); } catch { /* ignore */ }
  refreshNewsDot();
}
$('news-btn').onclick = openNews;
$('news-close').onclick = () => { $('news-panel').hidden = true; };
$('news-panel').onclick = (e) => { if (e.target.id === 'news-panel') $('news-panel').hidden = true; };
refreshNewsDot();
$('lang-btn').onclick = () => {
  $('settings-panel').hidden = true;
  $('lang-overlay').hidden = false;
};
$('lang-overlay').onclick = (e) => {
  if (e.target.id === 'lang-overlay') $('lang-overlay').hidden = true;
};

let helpTimer;
try {
  if (!localStorage.getItem('mk.helpSeen')) $('help').hidden = false;
} catch {
  $('help').hidden = false;
}
// PC only: a small key list at the bottom left (phones have the joystick and
// buttons instead). It folds down to one chip, and remembers that.
if (!input.isTouch) {
  const panel = $('keys-panel'), toggle = $('keys-toggle');
  const setFolded = (folded) => {
    panel.classList.toggle('folded', folded);
    toggle.setAttribute('aria-expanded', String(!folded));
  };
  let folded = false;
  try { folded = localStorage.getItem('mk.keysFolded') === '1'; } catch { /* ignore */ }
  setFolded(folded);
  toggle.onclick = () => {
    folded = !folded;
    setFolded(folded);
    toggle.blur();
    try { localStorage.setItem('mk.keysFolded', folded ? '1' : '0'); } catch { /* ignore */ }
  };
  panel.hidden = false;
  // Keep the chat log and the "revert look" chip above the panel.
  const fit = () => document.documentElement.style.setProperty('--keys-h', panel.offsetHeight + 'px');
  new ResizeObserver(fit).observe(panel);
  fit();
}
const refreshHelp = () => {
  // (and where the full guide is: ❓ › 📖)
  $('help-text').textContent = t(input.isTouch ? 'help.mobile' : 'help.desktop') + '\n' + t('help.more');
};
refreshHelp();
const dismissHelp = () => {
  if ($('help').hidden) return;
  $('help').hidden = true;
  try { localStorage.setItem('mk.helpSeen', '1'); } catch { /* ignore */ }
};
$('help-ok').onclick = dismissHelp;
// Running stamina (see config.stamina*).
const stamina = { v: 1, rest: 0, tired: false, boostUntil: 0 };
// Drinks (all alcohol-free, the bar and clubs too) keep your stamina full
// for a few minutes.
const DRINK_BOOST_MS = 3 * 60 * 1000;
const staminaEl = document.getElementById('stamina');
const staminaFill = document.getElementById('stamina-fill');
function updateStamina(dt, wantsRun, moving) {
  if (config.staminaUnlimited) return wantsRun;
  const boosted = performance.now() < stamina.boostUntil;
  if (boosted) { stamina.v = 1; stamina.tired = false; } // a drink: no tiring for a while
  staminaEl.classList.toggle('boost', boosted);
  const running = wantsRun && moving && !stamina.tired;
  if (running) {
    if (!boosted) stamina.v = Math.max(0, stamina.v - dt / config.staminaMax);
    stamina.rest = 0;
    if (stamina.v === 0) stamina.tired = true;
  } else {
    stamina.rest += dt;
    if (stamina.rest > config.staminaDelay) stamina.v = Math.min(1, stamina.v + (dt * config.staminaRegen) / config.staminaMax);
    if (stamina.tired && stamina.v >= config.staminaResume) stamina.tired = false;
  }
  staminaEl.hidden = stamina.v >= 1 && !boosted; // while boosted: a gold bar
  staminaFill.style.transform = `scaleX(${stamina.v})`;
  staminaEl.classList.toggle('tired', stamina.tired);
  return running;
}
let walkedFor = 0; // the hint closes by itself once the player has walked a bit
clearTimeout(helpTimer);

// Street name: shown in its original (Korean) form, with a translate toggle.
const namedRoads = map.roads.filter((r) => r.n);
let currentStreet = null;
let translated = false;
function updateStreetCard() {
  const nameEl = $('street-name'), subEl = $('street-sub'), btn = $('street-translate');
  if (!currentStreet) {
    nameEl.textContent = t('hud.unnamed');
    subEl.textContent = '';
    btn.hidden = true;
    return;
  }
  const lang = getLanguage();
  const original = currentStreet.ko || localName(currentStreet);
  const local = localName(currentStreet, lang);
  const canTranslate = lang !== 'ko' && local && local !== original;
  btn.hidden = !canTranslate;
  btn.textContent = t(translated ? 'hud.original' : 'hud.translate');
  if (canTranslate && translated) {
    nameEl.textContent = local;
    subEl.textContent = original;
  } else {
    nameEl.textContent = original;
    subEl.textContent = '';
  }
}
$('street-translate').onclick = () => {
  translated = !translated;
  updateStreetCard();
};
onLanguageChange(() => {
  refreshHelp();
  updateStreetCard();
});

function nearestStreet(x, z) {
  let best = null, bestD = 18 * 18;
  for (const r of namedRoads) {
    const hw = r.w / 2 + 4;
    for (let i = 0; i < r.p.length - 1; i++) {
      const d = distSqToSeg(x, z, r.p[i], r.p[i + 1]);
      if (d < bestD && d < (hw + 6) ** 2) {
        bestD = d;
        best = r.n;
      }
    }
  }
  return best;
}

// ---------- Weather ----------
// No weather chip in the HUD: the rain or snow on screen already says it
// (Yozi 2026-11-19; it also crowded the top-right chips on narrow phones).
const weather = new WeatherSystem({ scene, sun, hemi, ambient, region });

// The operators' season and held weather (admin.html → Weather,
// supabase/023_weather.sql), the same for everyone. A little after
// start, so it never holds up joining the world.
let weatherClient = null, stopWeather = null;
function watchWeatherSetting() {
  if (!cloud.client || cloud.client === weatherClient) return;
  stopWeather?.();
  weatherClient = cloud.client;
  stopWeather = watchWeather(weatherClient, (raw) => { weather.setSettings(raw); applyShowNow(raw); }); // (and an operator's "/드론쇼", "/불꽃놀이")
}
setTimeout(() => { cloud.onChange(watchWeatherSetting); watchWeatherSetting(); }, 4000);

// Rocking chairs: rock back and forth while sat in one (game/rocking.js).
// Downloaded the first time you sit in one, or someone near is rocking.
const rocking = lazyPanel(() => import('./game/rocking.js').then(({ createRocking }) => createRocking({
  get interior() { return mode === 'store' ? interior : null; }, get seated() { return seated; },
  get me() { return me; }, get others() { return others; }, t, resend: () => { sendTimer = 0; },
})), { tick: () => {}, state: () => {}, stop: () => {}, peer: () => {}, action: () => null });
// Gaming chairs on wheels: roll round your home sat in one (game/chair-roll.js).
// Downloaded the first time you sit in one, or someone near rolls one.
const chairRoll = lazyPanel(() => import('./game/chair-roll.js').then(({ createChairRoll }) => createChairRoll({
  get home() { return mode === 'store' ? decorGame.decor : null; }, get interior() { return mode === 'store' ? interior : null; }, get seated() { return seated; },
  get me() { return me; }, get moveRef() { return moveRef; }, rebuild: () => decorGame.rebuildDecor(),
})), { can: () => false, rolling: false, tick: () => {}, state: () => {}, stop: () => {}, peer: () => {} });
// The skin clinic's 물광 care (game/derm.js): downloaded the first time you
// lie on one of its beds. The 7-day shine itself is core/glow.js.
const derm = lazyPanel(() => import('./game/derm.js').then(({ createDerm }) => createDerm({
  get me() { return me; }, get cam() { return cam; }, get interior() { return mode === 'store' ? interior : null; }, get seated() { return seated; },
  get myLook() { return myLook; }, set myLook(v) { myLook = v; }, get wallet() { return wallet; }, get shop() { return shop; }, get sfx() { return sfx; },
  setLook, refreshWallet: () => refreshWallet(), t,
})), { tick: () => {}, stop: () => {}, action: () => null, busy: false });

// ---------- Multiplayer ----------
// The level's mark in front of other players' names (game/name-levels.js).
let nameLevels = null;
const markOfName = (name) => {
  try { if (!wallet.server) return Promise.resolve(null); } catch { return Promise.resolve(null); } // (before the wallet is made)
  nameLevels ||= import('./game/name-levels.js').then((m) => m.createNameLevels(() => (wallet.server ? wallet.client : null)));
  return nameLevels.then((n) => n.markOf(name));
};
const remoteOpts = { isOperator: isOperatorName, markOf: markOfName, titleOf: (name, id) => weeklyTitles.titleOf(name, id), coasterSeat: (ch, cs, q) => placeRemoteRider(ch, cs, q), tick: (q, all, dt) => {
  sky.remote(q, all, dt); zooVisit.peer(q); boatTaxi.peer(q);
  if ((q.target.he || q.target.hr) && !heli.loaded) heli.ready().catch(() => {}); // an operator's helicopter (game/helicopter.js)
  if (q.target.rk) rocking.ready().catch(() => {}); rocking.peer(q, dt);
  if (q.target.gr && !grillTable.loaded) grillTable.ready().catch(() => {}); // someone grilling at a table here
  if (q.target.wc) chairRoll.ready().catch(() => {}); chairRoll.peer(q, dt);
}, boardGame: () => boardGames.playing,
  feet: () => (mode === 'street' ? FEET : 0),
  groundAt: (x, z) => (mode === 'street' && bukhan.y(x, z) ? streetY(x, z) : 0), // (on Bukhansan's steep way they stand on the ground where you see them: core/players.js)
  onTap: (id, name) => chat.openPersonMenu(id, name), // (their profile card)
};
let others = new RemotePlayers(scene, $('labels'), remoteOpts);
// Everyone online on the whole map (net/online.js); without a server that
// can count, the people around you. The badge shows today's visitors (real
// accounts since midnight KST, supabase/072_today_count.sql) and, from 5
// people up, how many are on right now (Yozi 2026-11-23: a tiny "now" number
// puts new players off, and we never pad it). Operators always see "now".
// Everyone still counts, since the send rate uses it.
let onlineAll = 0, onlineToday = 0;
let onlineOp = !!import.meta.env?.DEV, onlineOpFor = null;
const ONLINE_SHOW_FROM = 5;
const refreshOnline = () => {
  const n = onlineAll || others.connected + 1;
  const parts = [];
  if (onlineToday > 0) parts.push(['👣', onlineToday, t('hud.today', { n: onlineToday })]);
  if (onlineOp || n >= ONLINE_SHOW_FROM) parts.push(['🟢', n, t('hud.online', { n })]);
  const el = $('online');
  el.hidden = !parts.length;
  // Phones show just "👣 28 · 🟢 6" (style.css hides .on-long); the full
  // words stay in the tooltip and for screen readers.
  const full = parts.map((p) => p[2]).join(' · ');
  el.title = full;
  el.setAttribute('aria-label', full);
  el.replaceChildren(...parts.flatMap(([ico, num, words], i) => [
    ...(i ? [' · '] : []),
    `${ico} `,
    Object.assign(document.createElement('span'), { className: 'on-long', textContent: words }),
    Object.assign(document.createElement('span'), { className: 'on-short', textContent: String(num), ariaHidden: 'true' }),
  ]));
};
onLanguageChange(refreshOnline);
let stopOnline = null;
// Its own id, not myId: the online count is open to everyone, and myId must
// stay unseen until it is claimed for chat (claimChatId below).
watchOnline(config.netProvider, config.net, crypto.randomUUID?.() || String(Math.random()).slice(2), (n, today = 0) => { onlineAll = n; onlineToday = today; refreshOnline(); })
  .then((stop) => { stopOnline = stop; if (tabParked) stop?.(); }).catch(() => {});
// Is this account an operator? (am_operator, supabase/009_admin.sql) Asked
// again only when the signed-in account changes.
setTimeout(() => {
  const ask = async () => {
    const who = cloud.user?.id || null;
    if (!cloud.client || who === onlineOpFor) return;
    onlineOpFor = who;
    try { const { data, error } = await cloud.client.rpc('am_operator'); onlineOp = !error && data === true; } catch { onlineOp = false; }
    refreshOnline();
  };
  cloud.onChange(ask); ask();
}, 4000);
// A newer build deployed while we play: ask for a refresh (core/update-check.js).
{
  const deployed = { current: __BUILD_ID__, fetchVersion: () => fetch(`${BASE}version.json?t=${Date.now()}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.v) };
  startUpdateCheck({ ...deployed, onNew: () => { if (!tabParked) showUpdateBanner(); } });
  watchMissingFiles({ ...deployed, onNew: () => showUpdateBanner(), onBroken: () => showUpdateBanner({ text: { title: () => t('error.partLoad'), sub: () => t('error.partLoadSub') } }) });
}
// Our spot on the map for operators' live view (net/where.js, admin.html).
// Inside a shop we report the street spot we came in from, and the shop.
// A hidden tab keeps reporting (browsers slow the timer down to about once a
// minute): it is still in multiplayer, and an operator watching admin.html
// in another tab of the same browser should still see their own game.
let streetSpot = null;
startWhereReports({
  get: () => {
    try {
      if (tabParked || !me?.root) return null;
      const out = outdoors(); // (an open-air Han River park is the street too)
      if (out) { const [x, z] = myWorldSpot(); streetSpot = { x, z }; }
      if (!streetSpot) return null;
      // How we moved since the last report, for the week's 🚲 ranking and 🦶 steps (supabase/104_weekly_titles_more.sql).
      const move = (riding === 1 && garage.current.type === 'bike') || riding === 2 ? 'bike' : weeklyTitles.walked() ? 'foot' : '';
      return { move, name: nickname, place: out ? 'street' : (interior?.store?.solo ? interior.front?.parkFront?.store?.id : interior?.store?.id) || mode, ...streetSpot }; // (the confession room: still "in the cathedral")
    } catch { return null; } // still starting up
  },
  send: (spot) => { weeklyTitles.reported(); return cloud.reportWhere(spot); },
});
let net = null;
let currentLook = myLook;
// K-POP café room sync (see enterKpopCafe).
// The video sits on the café's wall screen, behind the canvas (see
// placeKpopVideo).
const kpopLayer = document.createElement('div');
kpopLayer.className = 'kpop-layer';
kpopLayer.hidden = true;
const kpopVideo = document.createElement('div');
kpopVideo.className = 'kpop-video';
kpopLayer.append(kpopVideo);
document.getElementById('scene').before(kpopLayer); // behind the canvas
const kpop = new KpopRoom({ video: kpopVideo, tv: $('kpop-tv'), panel: $('kpop-panel'), send: (m) => net.sendEmote(m), toast: (x) => shop.toast(x) });
$('kpop-tv').querySelector('.kpop-unmute').onclick = () => { if (musicCafe.kpopSound.here()) setMusic(true); else kpop.unmute(); };
const SOLO = { sendState() {}, sendEmote() {}, sendLook() {}, disconnect() {} };
let idleTimer = 0, sendTimer = 0;
let teleports = 0; // how many times we jumped (taxi, map, warp), sent as st.tp
let lastSent = null; // set to null to resend our state at once (e.g. when someone joins)
// Off to the background: tell the people near once, so they show us asleep (Z.z.z, core/players.js) rather than losing us when our signal drops. Back: our next update wakes us.
document.addEventListener('visibilitychange', () => { if (!document.hidden) lastSent = null; else if (lastSent && !tabParked) net.sendState({ ...lastSent, s: 0, zz: 1 }); });
// Street rooms are split into cells (see net/area.js); a shop is one room.
// Gifts between people in the same room (see startGift).
const gifts = new GiftBox();
const giftUi = new GiftUI({ onAnswer: (gid, ok) => answerGift(gid, ok) });
// Gifts (game/gifts.js) are set up further down, but joining the first room
// (just below) already calls off any waiting gifts.
let giftsGame = null;
let wrapGifts = null; // gift-wrapped boxes handed to a friend next to you (game/wrap-gifts.js)
function dropGifts() { giftsGame?.dropGifts(); }
// "Friends only on the street" (net/area.js shows): when on, only friends
// see each other there and send each other their movement; inside a shop or
// a game room everyone does. Off since 2026-11-15 (Yozi: strangers should be
// seen too); kept as a switch, and the e2e turns it on (__mk.friendsOnly).
// The full map's dots are friends only instead (Yozi's choice): see getPlayers.
let streetFriend = null;
let friendsOnlyStreet = false;
const friendsOnlyMap = !testRoom && config.netProvider === 'supabase'; // (test rooms have no accounts: everyone)
// Is a friend among the people we see? (Then our movement goes at the full rate.)
const friendNear = () => { for (const p of others.players.values()) if (!p.hidden && streetFriend?.(String(p.name ?? '').trim())) return true; return false; };
let joinToken = 0;
let lastJoin = null; // [room, roomScene, hasArea]: rejoined after a rename
// Outdoors: on the street, or on an open-air Han River park's lawn (part of the street).
const outdoors = () => mode === 'street' || !!openParkHere();
const onStreetRoom = () => !!lastJoin && lastJoin[0] === roomId && lastJoin[1] === scene;
// Name tags are announced by each player's own game: ask the server who
// they really are (019_chat_names.sql) and correct a borrowed name. People
// joining together are asked about in one go.
const tagQueue = new Set();
let tagTimer = 0;
function checkTag(id) {
  if (config.netProvider !== 'supabase' || testRoom) return;
  tagQueue.add(id);
  if (tagTimer) return;
  tagTimer = setTimeout(async () => {
    tagTimer = 0;
    const room = others;
    const pairs = [...tagQueue].slice(0, 50).map((pid) => [pid, room.nameOf(pid)]).filter((p) => p[1] != null);
    for (const [pid] of pairs) tagQueue.delete(pid);
    tagQueue.clear();
    const fixes = await cloud.tagNames(pairs);
    for (const [pid, real] of fixes) {
      if (room !== others) return; // moved to another room meanwhile
      room.setName(pid, real ? filterText(cleanName(real).trim()) || '?' : '?');
    }
  }, 400);
}
// Claim myId for this account before anyone can see it, so only we can chat
// as myId (supabase/019_chat_names.sql). Asked once; asked again if the
// server couldn't be reached.
let chatIdClaim = null;
function claimChatId() {
  if (!chatIdClaim) {
    chatIdClaim = cloud.claimChatId(myId, 3000);
    chatIdClaim.then((r) => { if (r === 'offline') chatIdClaim = null; });
  }
  return chatIdClaim;
}
let watch = null; // the operators' 👁 view, in admin.html's frame only (game/watch.js)
async function joinRoom(room, roomScene, area = null) {
  if (tabParked || (WATCH && !watch?.on)) return;
  lastJoin = [room, roomScene, !!area];
  const token = ++joinToken;
  dropGifts(); // gifts are between people in the same room
  net?.disconnect();
  net = SOLO;
  for (const id of [...others.players.keys()]) others.leave(id);
  others = new RemotePlayers(roomScene, $('labels'), remoteOpts);
  refreshOnline();
  const handlers = {
    onJoin: (p) => {
      others.join({ ...p, name: filterText(cleanName(p.name).trim() || '?') });
      if (safety.isBlocked(p.id, others.nameOf(p.id))) others.hide(p.id);
      checkTag(p.id);
      refreshOnline(); lastSent = null;
      kpop.onPeerJoin(); // catch them up on the song playing in the K-POP café
      homeVisitsLoaded?.onJoin(p.id); // a visitor in my home: the furniture, or out (game/home-visits.js)
      liveStage.onJoin(p.id); // a singer on the live café's stage sends them the voice
    },
    onLeave: (id) => { homeVisitsLoaded?.onLeave(id); boardGames.peerGone(id); folkYard.peerGone(id); liveStage.onLeave(id); recurve.gone(id); sky.gone(id); heli.gone(id); if (iceRink.loaded) iceRink.gone(id); tandemGone(id); taxi.onLeave(id); if (!others.keepAsleep(id)) others.leave(id); interior?.dartPins?.clear(id); refreshOnline(); },
    onState: (id, st) => {
      others.state(id, st);
      watch?.heard(id);
      // Their taxi (game/taxi.js watchCab): only when it changes.
      const p = others.players.get(id), cab = st.cab || null;
      if (p && cab !== (p.cab ?? null)) { p.cab = cab; taxi.ready().then((tx) => tx.watchCab(id, cab, p), () => {}); }
    },
    onEmote: (id, e) => {
      if (homeVisitsLoaded?.onMsg(id, e)) return; // someone's home: its furniture (game/home-visits.js)
      if (liveStage.onMsg(id, e)) return; // the live café's voice set-up (game/live-stage.js)
      if (sky.onMsg(id, e)) return; // carrying someone in flight (game/sky-flight.js)
      if (heli.onMsg(id, e)) return; // a seat in an operator's helicopter (game/helicopter.js)
      if (tunnel.onMsg(id, e)) return; // an operator digs down or up near us (game/tunnel.js)
      if (iceRink.loaded && iceRink.onMsg(id, e)) return; // two skating together (game/ice-pair.js)
      if (parseSnowMsg(e)) { if (!safety.isBlocked(id, others.nameOf(id))) snowman.onMsg(id, parseSnowMsg(e)); return; }
      if (parseTandem(e)) { onTandemMsg(id, parseTandem(e)); return; }
      if (parseGift(e)) { onGiftMsg(id, parseGift(e)); return; }
      if (parseWrap(e)) { wrapGifts?.onMsg(id, parseWrap(e)); return; }
      if (parseTaxi(e)) {
        const m = parseTaxi(e);
        const heard = (tx) => { if (tx.onMsg(id, others.nameOf(id) || '?', m)) action = STALE; };
        if (m.to !== myId || safety.isBlocked(id, others.nameOf(id))) return;
        if (taxi.loaded) heard(taxi);
        else if (m.verb === 'ask') taxi.ready().then(heard, () => {}); // (a friend's first offer brings the taxi code)
        return;
      }
      if (parseTarot(e)) {
        const m = parseTarot(e);
        if (m.to === myId && !safety.isBlocked(id, others.nameOf(id))) {
          loadInterior().then(() => tarotGame().tarotUi.ready()).then((ui) => { // (the tarot code and its panel download on the first message)
            if (!ui.heard(id, others.nameOf(id) || '?', m)) return;
            shop.toast(fmt(L(tarot.TAROT_TEXT.invited), { name: others.nameOf(id) || '?' }));
            action = STALE;
          }, () => {});
        }
        return;
      }
      if (parseStar(e)) { const m = parseStar(e), name = others.nameOf(id); if (m.to === myId && !safety.isBlocked(id, name)) fortune.heard(id, name || '?', m); return; } // star signs together (game/fortune.js)
      if (parseKpop(e)) { kpop.onMsg(parseKpop(e)); return; }
      if (parseFilm(e)) { kpop.onMsg(parseFilm(e)); return; }
      if (parseKaraoke(e) != null) { if (karaokeUi.loaded || interior?.stations?.karaoke) karaokeUi.addScore(others.nameOf(id) || '?', parseKaraoke(e)); return; }
      if (boardGames.onMsg(id, e)) return; // board games at the café (game/board-games.js)
      if (folkYard.onMsg(id, e)) return; // yutnori with people in Namsangol's yard (game/folk-yard.js)
      if (arcadeGame.onMsg(id, e)) return; // the fighting game, bowling and darts with people in the room (game/arcade.js)
      if (typeof e === 'string' && e.startsWith('arch:')) { if (!safety.isBlocked(id, others.nameOf(id))) archery.hear(id, e, others.nameOf(id), others.charOf(id)); return; } // 국궁 at Modu Archery Range (game/archery-near.js)
      if (typeof e === 'string' && e.startsWith('rcv:')) { if (!safety.isBlocked(id, others.nameOf(id))) recurve.hear(id, e, others.nameOf(id), others.charOf(id)); return; } // 양궁 at Modu Archery Field (game/recurve-near.js)
      if (parseHonk(e)) {
        const at = others.positionOf(id);
        if (at && !safety.isBlocked(id, others.nameOf(id))) motionSound.honk(parseHonk(e), hearGain(Math.hypot(at.x - me.root.position.x, at.z - me.root.position.z)));
        return;
      }
      if (e === BELL_MSG) { onPeerBell(id); return; }
      if (e === 'camflash') { if (!safety.isBlocked(id, others.nameOf(id))) cameraKit.flash(others.rootOf(id)); return; } // their camera's flash (game/camera.js)
      if (typeof e === 'string' && e.startsWith('sniff:')) { onPeerSniff(id, e.slice(6)); return; }
      if (typeof e === 'string' && e.startsWith('fishph:')) { onPeerFishing(id, e.slice(7)); return; }
      if (typeof e === 'string' && e.startsWith('bigfish:')) { onPeerTrophy(id, e.slice(8)); return; }
      if (parseBite(e)) { if (parseBite(e) === myId) onBitten(id); return; }
      if (parseRaceMsg(e)) { poolGame.onPoolRace(id, parseRaceMsg(e)); return; }
      if (parseLineMsg(e)) {
        if (interior?.store.workshop === 'runway' && !safety.isBlocked(id, others.nameOf(id))) runwayLine.heard(id, parseLineMsg(e), Date.now());
        return;
      }
      if (parseRunwayMsg(e)) {
        const m = parseRunwayMsg(e);
        if (interior?.store.workshop === 'runway' && !safety.isBlocked(id, others.nameOf(id))) { runwayReact(others.rootOf(id), m.tier, m.word); if (m.pose) runwayPose(others.charOf(id), m.pose); }
        return;
      }
      if (typeof e === 'string' && e.startsWith('bp:')) { ballparkCams.onMsg(id, e); return; } // (game/ballpark-cams.js)
      if (typeof e === 'string' && e.startsWith('gc:')) { gocheok.onMsg(id, e); return; } // (game/gocheok-concert.js)
      if (typeof e === 'string' && e.startsWith('ll:')) { // a love lock for two (ui/love-lock-ui.js): only from a friend, only while I'm at the heart
        const m = parsePair(e), name = others.nameOf(id);
        if (!m || m.to !== myId || !name || safety.isBlocked(id, name)) return;
        if (m.v === 'ask' && (chat?.friendStatus?.(name) !== 'friend' || mode !== 'street' || namsanWalk.awayFromHeart(me.root.position))) { net.sendEmote(pairMsg({ v: 'no', to: id, rid: m.rid, why: 'far' })); return; }
        loveLockUi.onPair(id, name, m);
        return;
      }
      if (typeof e === 'string' && e.startsWith('fc:')) { const fcm = parseContest(e); if (fcm) fishContest.onMsg(id, fcm); return; } // a fishing contest with a friend (game/fish-contest.js)
      if (parseHi5(e)) { if (parseHi5(e) === myId && !safety.isBlocked(id, others.nameOf(id))) onHi5(id); return; }
      if (quickChat.hear(id, e)) return; // set lines, read in my language (game/quick-chat.js)
      const em = getEmote(e);
      if (em && !safety.isBlocked(id, others.nameOf(id))) others.emote(id, em.anim, em.emoji, em.dance, em.beats); // ignore unknown emotes
    },
    onLook: (id, look) => others.setLook(id, look),
    // serverName: the sender's real name, when the server sent it
    // (019_chat_names.sql); the name tag itself comes from the sender.
    // saidName: the name they announced, for someone around us we don't show
    // (a stranger on the street): their line goes in the chat log only.
    onChat: (id, raw, serverName, saidName) => {
      if (!config.chatEnabled || safety.isBlocked(id, others.nameOf(id))) return;
      const text = inDharmaHall() ? '🙏' : filterText(cleanChat(raw)); // (the silent hall: whatever was sent, only 🙏 shows)
      if (!text) return;
      if (others.nameOf(id) == null) {
        const who = filterText(cleanName(serverName || saidName || '').trim());
        if (!who || safety.isBlocked(id, who)) return;
        addChatLine(who, text, '', id);
        recentLines.set(id, (recentLines.get(id) || []).concat(text).slice(-10));
        return;
      }
      // On the street only people within a few metres are heard, briefly.
      const street = !interior;
      if (street) {
        const at = others.positionOf(id);
        if (!at || Math.hypot(at.x - me.root.position.x, at.z - me.root.position.z) > config.chatStreetRadius) return;
      }
      const ms = street ? config.chatStreetSeconds * 1000 : 6000;
      const quiet = inLibrary();
      const tagName = others.chat(id, text, ms, quiet ? 'chat whisper' : 'chat');
      if (!tagName) return;
      const real = serverName && filterText(cleanName(serverName).trim());
      addChatLine(real || tagName, text, quiet ? 'whisper' : '', id);
      const log = (recentLines.get(id) || []).concat(text).slice(-10);
      recentLines.set(id, log);
    },
  };
  const joinedLook = currentLook;
  try {
    if (config.netProvider === 'supabase' && !testRoom && !WATCH) await claimChatId();
    if (token !== joinToken) return; // a newer join won
    const n = await createAreaNet(config.netProvider, handlers, { ...config.net, accessToken: () => cloud.accessToken(), claimChatId }, {
      // (The street at the all-1/4 size has a room of its own: someone whose
      // page is still on the other size would walk through its buildings.)
      room: area && QUARTER ? `${room}~q` : watch ? watch.room(room) : room, chatRoom: room, ghost: watch?.ids || null, self: { id: myId, name: nickname, look: joinedLook },
      cellSize: area ? config.netCellSize : 0, x: area?.x, z: area?.z,
      // Debug test rooms play without an account (no cloud save), and the
      // private chat channel only carries chat from accounts: chat there on
      // the room channels instead.
      privateChat: !testRoom,
      shows: area ? (p) => !friendsOnlyStreet || !!streetFriend?.(String(p.name ?? '').trim()) : null,
    });
    if (token !== joinToken) { n.disconnect(); return; } // a newer join won
    net = n;
    // Tell the room where we are now. What we sent while joining went
    // nowhere, and an unchanged state is only re-sent on the idle heartbeat
    // (counted in frame time: on a slow device that is minutes away), so
    // the people already there would see us stand at the map's origin.
    lastSent = null; sendTimer = 0;
    // The look changed while we were connecting (the pool hall puts swimwear
    // on as you come in and takes it off as you leave): tell the new room.
    if (currentLook !== joinedLook) n.sendLook?.(currentLook);
  } catch (err) {
    // Keep playing solo if the realtime service is unreachable.
    console.warn('Multiplayer unavailable:', err);
    if (token === joinToken) {
      net = SOLO;
      // Try again in a while (a busy server, a network blip), unless we
      // have moved on to another room by then.
      setTimeout(() => {
        if (token !== joinToken || net !== SOLO) return;
        const [wx, wz] = myWorldSpot();
        joinRoom(room, roomScene, area ? { x: wx, z: wz } : null);
      }, config.netRetrySeconds * 1000);
    }
  }
}
// Rename at the name tag workshop: costs coins; others see it after a quick
// rejoin of the room we are in. Resolves to 'ok', 'same', 'empty', 'poor'
// or 'taken' (someone else uses that name).
// May I change my name now, and for how much? The first change after
// picking a name is free and immediate, then one change per 7 days. The
// server decides when it can be asked (019_chat_names.sql; operators never
// wait, 027_operator_rename.sql), this browser's
// record otherwise. { free, waitDays, cost }
async function renameInfo() {
  const st = (await cloud.nameStatus()) || renameState(identity);
  return { ...st, cost: st.free ? 0 : RENAME_COST };
}
// fromServer: the server already has this name for my account (changed on
// another device or by an operator): just use it here, no checks or cost.
async function renameMe(raw, { fromServer = false } = {}) {
  const clean = cleanName(raw).trim();
  if (!clean) return 'empty';
  const next = filterText(clean.slice(0, 16));
  if (next === nickname) return 'same';
  if (!fromServer) {
    if (isReservedName(clean)) return 'reserved';
    const info = await renameInfo();
    if (info.waitDays > 0) return 'wait';
    if (wallet.coins < info.cost) return 'poor';
    const claimed = await cloud.claimName(clean);
    if (claimed === 'taken' || claimed === 'wait') return claimed;
    if (info.cost && !wallet.spend(info.cost, { k: 'ledger.rename' })) return 'poor';
  }
  nickname = next;
  if (chat.friendBackend instanceof LocalFriends) chat.friendBackend.setName(nickname);
  identity = fromServer
    ? { ...identity, name: clean }
    : { ...identity, name: clean, nameAt: Date.now(), renames: (identity.renames || 0) + 1, renamedAt: Date.now() };
  saveIdentity(identity);
  try { localStorage.setItem('mk.name', clean); } catch { /* ignore */ }
  $('nickname').value = clean;
  styleMyTag(myLook);
  weeklyTitles.start();
  emblemUi.name = nickname;
  if (!fromServer) me.play('cheer');
  if (lastJoin && net !== SOLO) {
    const [room, roomScene, hasArea] = lastJoin;
    joinRoom(room, roomScene, hasArea ? { x: me.root.position.x, z: me.root.position.z } : null);
  }
  return 'ok';
}
// Leave multiplayer (e.g. inside your own home).
function goSolo(roomScene) {
  joinToken++;
  net?.disconnect();
  net = SOLO;
  for (const id of [...others.players.keys()]) others.leave(id);
  others = new RemotePlayers(roomScene, $('labels'), remoteOpts);
  refreshOnline();
}
net = SOLO;
// Same browser, second tab: the newest tab plays, older ones step aside so
// you never appear twice on the street (see core/single-tab.js).
// Same idea across devices: if this account's save was opened on another
// phone or computer, this one stops saving and steps aside the same way, so
// it never overwrites the newer progress there (see core/cloud-save.js).
function stepAside(icon, title, hint) {
  if (tabParked) return;
  tabParked = true;
  releaseTab(); // a tab that stepped aside no longer answers newer tabs
  joinToken++; // a join still connecting disconnects itself
  net?.disconnect();
  net = SOLO;
  for (const id of [...others.players.keys()]) others.leave(id);
  stopOnline?.();
  renderer.setAnimationLoop(null);
  try { music.ctx?.suspend(); sfx.ctx?.suspend(); } catch { /* still starting up */ }
  const box = document.createElement('div');
  box.className = 'overlay dim';
  box.id = 'other-tab';
  box.innerHTML = '<div class="panel small"><div class="logo"></div><h2></h2><p></p><button class="primary"></button></div>';
  box.querySelector('.logo').textContent = icon;
  box.querySelector('h2').textContent = t(title);
  box.querySelector('p').textContent = t(hint);
  const btn = box.querySelector('button');
  btn.textContent = t('tab.playHere');
  btn.onclick = () => location.reload(); // reloading claims this tab again
  box.style.zIndex = 10000;
  document.body.appendChild(box);
}
onTabTaken = () => stepAside('🗂️', 'tab.elsewhere', 'tab.elsewhereHint');
if (tabTaken) onTabTaken();
cloud.onElsewhere(() => stepAside('📱', 'device.elsewhere', 'device.elsewhereHint'));
// The account's save came in after the game started on this device's older
// copy: reload once to play the account's save (never save the old one over it).
cloud.onStale(() => {
  let again = false;
  try { again = sessionStorage.getItem('mkcloud.staleReload') === '1'; sessionStorage.setItem('mkcloud.staleReload', '1'); } catch { /* no storage */ }
  if (again) stepAside('📱', 'device.elsewhere', 'device.elsewhereHint');
  else location.reload();
});
joinRoom(roomId, scene, { x: me.root.position.x, z: me.root.position.z });

// Emote wheel. (ui/emote-wheel.js)
const emoteWheel = createEmoteWheel({
  get onSquare() { return onSquare; }, get me() { return me; }, get net() { return net; }, $, missionEvent,
  myLabel, quick: () => quickChat, // (the 💬 petal: game/quick-chat.js)
  room: () => (mode === 'store' ? interior?.store?.workshop || null : hyeonchungwon.inside ? 'hyeonchung' : null), // (some rooms, and the National Cemetery's grounds, swap a few emotes: data/emotes.js)
});
const { closeWheel } = emoteWheel;

// Text chat, chat codes, friends and friend chat. (game/chat.js)
// Sky view for operators (game/sky-flight.js): chat codes, flying costumes.
// Downloaded at an operator's first code, or when a flyer comes into view or
// offers to carry us; until then nobody is flying.
const sky = lazyPanel(() => import('./game/sky-flight.js').then(({ createSkyFlight }) => createSkyFlight({
  get me() { return me; }, get mode() { return mode; }, get currentLook() { return currentLook; }, setLook,
  get shop() { return shop; }, get busy() { return !!(riding || seated || ride || namsanCable.busy || boatTaxi.busy || heli.busy); },
  // (on an open-air park's lawn, Modu Land's island or a Han River park:
  // step back onto the street where you stand, then take off from there)
  leaveOpenPark: () => { if (mode === 'store' && interior?.store?.open && seated == null && !ride) leaveStore(true); },
  cloud, input, scene, cam, bounds, blocked: (x, z) => collision.blocked(x, z, PLAYER_R),
  buildings: solidBuildings, myId, get net() { return net; }, get others() { return others; },
  isBlocked: (id) => safety.isBlocked(id, others.nameOf(id)),
  places: () => [
    ...zones.signs.map((i) => ({ name: localName(i.zone.name, getLanguage()) || '', x: i.x, z: i.z, icon: '📍' })),
    ...storefronts.items.filter((i) => !i.alt).map((i) => ({ name: localName(i.store.name, getLanguage()) || '', x: i.door.x, z: i.door.z, icon: '🏬' })),
  ],
})), {
  busy: false, gone: () => {}, state: () => {}, update: () => {},
  remote: (q) => { if (q.target?.fl || q.target?.cr) sky.ready().catch(() => {}); },
  onMsg: (id, e) => {
    if (!parseSkyMsg(e)) return false;
    sky.ready().then((s) => s.onMsg(id, e), () => {});
    return true;
  },
});
// The operators' helicopter (game/helicopter.js): "/헬기" calls it. Downloaded
// at an operator's first call, or when an operator near us has one.
const heli = lazyPanel(() => import('./game/helicopter.js').then(({ createHelicopter }) => createHelicopter({
  get me() { return me; }, get mode() { return mode; }, get shop() { return shop; }, get others() { return others; }, get sfx() { return sfx; }, get net() { return net; },
  get occupied() { return !!(riding || seated || ride || namsanCable.busy || boatTaxi.busy || sky.busy); },
  cloud, scene, input, cam, bounds, myId, buildings: solidBuildings, blocked: (x, z, r) => collision.blocked(x, z, r), groundY: (x, z) => streetY(x, z),
  isOperatorName, isBlocked: (id) => safety.isBlocked(id, others.nameOf(id)), resend: () => { sendTimer = 0; },
})), {
  state: () => {}, update: () => {}, gone: () => {}, mine: null, count: 0, busy: false,
  onMsg: (id, e) => {
    if (!parseHeliMsg(e)) return false;
    heli.ready().then((h) => h.onMsg(id, e), () => {});
    return true;
  },
});
// The operators' tunnel (game/tunnel.js): "/땅굴 <place>" digs down here and
// up there. Downloaded at an operator's first dig, or when one digs near us.
const tunnel = lazyPanel(() => import('./game/tunnel.js').then(({ createTunnel }) => createTunnel({
  get me() { return me; }, get mode() { return mode; }, get shop() { return shop; }, get others() { return others; }, get net() { return net; },
  get occupied() { return !!(riding || seated || ride || namsanCable.busy || boatTaxi.busy || seoulDal.busy || sky.busy || heli.busy || subway.metro); },
  cloud, scene, input, $, myLabel, findFreeSpot, moveMeTo, leaveStore, groundY: (x, z) => streetY(x, z), mapView: () => mapView.ready(),
  isOperatorName, isBlocked: (id) => safety.isBlocked(id, others.nameOf(id)),
})), {
  update: () => {}, busy: false,
  onMsg: (id, e) => {
    if (!parseTunnelMsg(e)) return false;
    tunnel.ready().then((tn) => tn.onMsg(id, e), () => {});
    return true;
  },
});
const chat = createChat({
  sky, heli, tunnel, get invest() { return invest; },
  get others() { return others; }, get shop() { return shop; }, get googleFail() { return googleFail; },
  get CODE_TEXT() { return CODE_TEXT; }, get wallet() { return wallet; },
  get myLook() { return myLook; }, set myLook(v) { myLook = v; }, get inventory() { return inventory; },
  get nickname() { return nickname; }, get net() { return net; }, get sfx() { return sfx; }, $, OPERATOR_TEXT,
  get cameraKit() { return cameraKit; }, // (album photos in MODUTALK: game/camera-kit.js)
  cloud, input, myId, myLabel, recentLines, refreshItems, refreshWallet, safety, setLook, firstVisit,
  onChatSent: () => playCounts.chat(), // retention counts (core/sessions.js)
  get whisper() { return inLibrary(); },
  get silent() { return inDharmaHall(); }, // (a temple's silent dharma hall: 🙏 only)
  // In the cathedral's confession room, what you type goes to the priest only.
  get confession() { return mode === 'store' && interior?.confession ? { hear: (s) => interior.confession.hear(s), placeholder: L(roomKit().CONFESSION_TEXT.placeholder) } : null; },
  get me() { return me; }, get camera() { return streetCam(); }, // where a friend request's sender is (core/friends.js whereIs)
  streetPos: () => myPlace(),
  onFriendLetter: (name, body) => wrapGifts?.onLetter(name, body), // a wrapped gift's letter (game/wrap-gifts.js)
  renderer, // ("my character" profile faces are drawn with it, game/face-portrait.js)
  hi5: (o) => pressHi5(o), // (the profile card's high five: game/person-card.js)
  hi5Near: (id) => { const q = others.positionOf(id); return !!q && !riding && !seated && Math.hypot(q.x - me.root.position.x, q.z - me.root.position.z) <= 2.5; },
});
const { cleanChat, addChatLine } = chat;
// Quick chat: set lines from the emote wheel's 💬, each reader in their own language. (game/quick-chat.js, loaded when first used)
const quickChat = quickChatDoor({
  $, myLabel, safety, addChatLine, get net() { return net; }, get others() { return others; }, get me() { return me; },
  get nickname() { return nickname; }, whisper: () => inLibrary(), silent: () => inDharmaHall(), street: () => !interior,
  onSent: () => playCounts.chat(),
});
// Tap someone (their body; name tags are tapped in core/players.js): their profile card.
{
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = e.isPrimary ? { x: e.clientX, y: e.clientY, at: performance.now() } : null; });
  canvas.addEventListener('pointerup', (e) => {
    const d = down;
    down = null;
    if (!d || performance.now() - d.at > 450 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) return;
    const r = canvas.getBoundingClientRect();
    const who = others.pickAt(e.clientX - r.left, e.clientY - r.top, streetCam(), r.width, r.height);
    if (who) chat.openPersonMenu(who.id, who.name);
  });
}
streetFriend = (name) => chat.friendStatus(name) === 'friend';

// ---------- Stores, zones, map, guide ----------
let mode = 'street';
let activeScene = scene;
let activeCollision = collision;
let interior = null; // { store, scene, products, collision, front }
// In the library chat shows in grey, like a whisper.
const inLibrary = () => interior?.store.category === 'library';
// In a temple's silent dharma hall nothing but 🙏 is said (game/chat.js).
const inDharmaHall = () => mode === 'store' && interior?.store.workshop === 'dharmahall';
let action = null; // what the action button does right now
// Assign to `action` to force the button to refresh on the next frame
// (null would compare equal to "no action" and leave a stale button showing).
const STALE = { key: '\0', run() {} };

const cart = new Cart();
// Food dex: every food you buy is recorded (see core/food-dex.js).
const foodDex = new FoodDex();
function recordFood(store, product, quiet = false) {
  if (!isFood(store, product)) return false;
  const isNew = foodDex.add(store, product);
  missionEvent('food', null, { fresh: !!isNew }); // (Seoul Outing: "try ten foods you never had")
  const all = allFoods(storeData).length;
  if (!quiet) shop.toast(!FOOD_DEX_OPEN ? t('shop.added') : isNew ? `📖 ${L(DEX_NEW)} ${localName(product.name, getLanguage())} (${foodDex.kinds}/${all})` : `${t('shop.added')} · 🍽️ ${foodDex.kinds}/${all}`);
  refreshDexBtn();
  return true;
}
// The food dex is closed for now (Yozi 2026-11-17): it comes back as a
// restaurant tour (맛집투어). Purchases are still recorded for it.
const FOOD_DEX_OPEN = false;
const DEX_NEW = { en: 'New in your food dex!', ko: '도감 등록!', ja: '図鑑に登録！', zh: '图鉴新登记！' };
const shop = new ShopUI({
  cart,
  onTryOn: (product) => {
    setLook({ ...currentLook, ...(hanbokById(product.rent)?.wear || product.tryOn || ITEMS[product.item || product.outfit]?.wear) });
    $('revert-look').hidden = false;
    shop.toast(t('shop.tried'));
  },
  onExit: () => (subway.metro ? metroGetOff() : escapeRoom.loaded && escapeRoom.askQuit() ? null : arctic.exit() ? null : walkOutOf()), // (in an escape game: "give up?" first)
  // Perfume tester: see the effect once next to you, for free. Only you see
  // it, and no scent stays on.
  onSniff: (product) => {
    const pf = perfumes.get(product.id);
    if (!pf) return;
    const p = me.root.position;
    scentFx.attach(activeScene);
    scentFx.puff(p.x, p.y, p.z, pf.fx, true);
    sfx.pop?.();
    // Friends shopping in the same shop see it too: one small message, only
    // inside a shop (its own room), at most one every 2 seconds.
    const now = performance.now();
    if (interior && now - lastSniffSent > 2000) { lastSniffSent = now; net.sendEmote('sniff:' + pf.product.id); }
  },
  onAdd: (product) => recordFood(shop.store, product),
  onAdopt: (product) => {
    adoptPet(product.adopt);
    // Adopted at an animal café: the animal leaves with you instead of staying in the room.
    const left = inventory.has(product.adopt) && interior?.pets?.list.find((q) => q.adopt === product.adopt);
    if (left) interior.pets.remove(left);
  },
  owns: (id) => inventory.has(id),
  howMany: (id) => inventory.count(id),
  canBuyMore: (id) => inventory.canAdd(id),
  // Christmas carol records at Pan Records (game/carol-music.js): limited-time, 7 days from buying.
  records: {
    info: (id) => ({ mine: inventory.has(id), days: timedWear.left(id), price: ITEMS[id].price }),
    buy(product) {
      const id = product.record, it = ITEMS[id];
      if (!it?.record || inventory.has(id)) return;
      if (!inCarolSeason()) { shop.toast(t('carol.over')); return; }
      const note = { name: it.name, at: interior?.store.name };
      if (!wallet.spend(it.price, note)) { shop.toast(t('pet.noCoins', { n: it.price - wallet.coins })); return; }
      inventory.add(id);
      receipts.record(id, it.price, wallet.lastOp, note); // (its server receipt: the server drops it after 7 days too, supabase/106)
      timedWear.bought(id);
      refreshWallet();
      sfx.pop?.();
      shop.toast(t('carol.bought'), 6000);
    },
  },
  timedLeft: (id) => (ITEMS[id]?.secs && inventory.has(id) ? { days: timedWear.left(id), more: timedWear.canExtend(id) } : null), // (a Christmas piece: days left, and may it get 7 more)
  hasUmbrella: (product) => hasUmbrella(product),
  onUmbrella: (product) => buyUmbrella(product),
  onOutfit: (product) => outfitAction(product.item || product.outfit),
  onRent: (product) => rentHanbok(product),
  // The Christmas sleigh bike skin sold at Pop-up B (core/bike-garage.js BODY_SKINS).
  ride: {
    info: (id) => {
      const B = BODY_SKINS[id];
      if (!B) return null;
      const end = garage.hasBody(id) ? garage.bodyEnd(id) : 0;
      return { price: B.price, days: end ? Math.max(1, Math.ceil((end - Date.now()) / 86400000)) : 0, on: garage.s.skin.body === id };
    },
    act: (product) => {
      const id = product.ride;
      if (garage.hasBody(id)) { const on = garage.s.skin.body === id; garage.setBody(on ? null : id); applyRide(); return on ? 'off' : 'on'; }
      const r = garage.buyBody(id, wallet);
      refreshWallet();
      if (r !== 'bought') return r === 'poor' ? 'poor' : null;
      sfx.pop?.();
      applyRide();
      return 'on';
    },
    coins: () => wallet.coins,
  },
  // Lighting shops: a lamp for your home (core/furniture.js), placed with Decorate.
  onFurniture: (product) => {
    const id = product.furniture;
    const extend = inventory.has(id) && timedWear.canExtend(id); // (a Christmas piece bought again: 7 more days, once: core/xmas-decor.js)
    if (!extend && !inventory.canAdd(id)) return; // (most home pieces can be bought again: a second chair)
    if (furnitureById(id)?.mount && !product.mount) return void decorGame.pickMount(product, (mount) => shop.onFurniture({ ...product, mount })); // (a big TV: on a stand or on the wall? game/tv.js)
    const coins = coinsFor(product.price), note = { name: product.name, at: (interior?.store || shop.store)?.name }; // (shop.store: a stand on the street, the greenhouse's pot plants)
    if (!wallet.spend(coins, note)) { shop.toast(fmt(L(DINE_TEXT.poor), { n: coins })); return; }
    if (extend) { receipts.recordExt(id, wallet.lastOp); timedWear.extend(id); } else {
      inventory.addCopy(id);
      receipts[inventory.count(id) > 1 ? 'recordCopy' : 'record'](id, coins, wallet.lastOp, note); // (every item keeps its server receipt, one per copy)
      timedWear.bought(id);
    }
    refreshWallet();
    labelDecor();
    sfx.pop?.();
    clerk && say(clerk, $('labels'), ['감사합니다!', 'gamsahamnida!', 'Thank you!']);
    shop.toast(extend ? t('xmas.more', { d: timedWear.left(id) }) : ITEMS[id]?.treeDeco ? t(inventory.has('xmas-tree') ? 'xmas.forTree' : 'xmas.needTreeBought') : fmt(L(HOME_TEXT.bought), { name: localName(product.name, getLanguage()) }));
  },
  rentLeft: (product) => (isRenting(hanbokRental.rental, product.rent) ? timeLeft(hanbokRental.rental) : 0),
  wearing: (id) => isWorn(ITEMS[id], myLook),
  canGift: (product) => !product.camera && canGift(product),
  onGift: (product) => startGift(interior?.store || shop.store, product), // (shop.store: a stand on the street)
  giftLabel: () => L(GIFT_TEXT.button),
  canWrap: (product) => !product.camera && !!wrapGifts?.canWrap(product), // (a camera's film is counted on the buyer's account: not a gift)
  onWrap: (product) => wrapGifts?.wrap(interior?.store || shop.store, product),
  // Shops that sell things to take home: pay coins, carry it in your hand
  // (food as a takeout box, drinks as a cup, anything else in a shopping bag).
  onBuy: (product, coins) => {
    if (!onSale(product) || itemSoon(shop.store, product)) return false; // a limited edition outside its dates, or not sold yet
    if (product.ingredient) return buyIngredient(product, coins);
    if (product.letter) return wrapGifts.buyLetter(product, coins); // letter paper: sheets in the bag
    if (product.camera) return cameraKit.buy(product); // a camera, film, or the developing counter (game/camera.js)
    const perfume = product.perfume && perfumes.has(product.id); // (perfume goes to the wardrobe, not the hand)
    if (!perfume && !handReady()) return false;
    if (!wallet.spend(coins, { name: product.name, at: interior?.store.name })) { shop.toast(fmt(L(DINE_TEXT.poor), { n: coins })); return false; }
    refreshWallet();
    const kind = goodsKind(product);
    if (perfume) bag.addVanity({ kind: 'perfume', p: product.id, sips: SPRAYS, name: localName(product.name, 'en') });
    else holdNew(kind === 'gift' ? { kind, sips: 1, name: localName(product.name, 'en'), icon: SHOP_ICON[product.model] || '🛍️' } : { kind, sips: kind === 'food' ? product.bites || FOOD_BITES : COFFEE_SIPS, name: localName(product.name, 'en'), ...(product.snack ? { snack: product.snack } : {}) });
    if (kind !== 'gift') recordFood(shop.store, product, true);
    const seller = sellerOf(product) || parkClerk();
    seller && say(seller, $('labels'), ['감사합니다!', 'gamsahamnida!', t('coffee.enjoy')]);
    shop.toast(fmt(L(product.perfume ? PERFUME_TEXT.got : GOODS_TEXT.got), { name: localName(product.name, getLanguage()) }));
    return true;
  },
  onTake: (product) => {
    if (!handReady()) return;
    holdNew({ kind: 'coffee', sips: COFFEE_SIPS, name: localName(product.name, 'en') });
    recordFood(shop.store, product, true);
    clerk && say(clerk, $('labels'), ['맛있게 드세요!', 'masitge deuseyo!', t('coffee.enjoy')]);
    shop.toast(t('coffee.got', { name: localName(product.name, getLanguage()) }));
  },
});

// Market sellers call out to you as you walk past their stall (now and then).
const STALL_HI = [['어서 오세요!', 'eoseo oseyo!', 'Welcome!'], ['맛보고 가세요!', 'matbogo gaseyo!', 'Come have a taste!'], ['방금 만들었어요!', 'banggeum mandeureosseoyo!', 'Freshly made!'], ['구경하고 가세요!', 'gugyeonghago gaseyo!', 'Take a look!']];
let stallHiAt = 0;
function greetAtStalls(p, list = interior.vendorNpcs, lines = STALL_HI) {
  const now = performance.now();
  if (now - stallHiAt < 12000) return;
  const o = list.find((v) => Math.hypot(p.x - v.ch.root.position.x, p.z - v.ch.root.position.z) < 2.4 && now - (v.hiAt || 0) > 40000);
  if (!o) return;
  stallHiAt = o.hiAt = now;
  o.ch.wave();
  say(o, $('labels'), lines[Math.floor(Math.random() * lines.length)]);
}
// At the park's market, the stall's own seller thanks you (not the kiosk clerk).
function sellerOf(product) {
  const hp = hanPark() || (mode === 'street' && (nightCarts.here(me.root.position) || bungeoTruck.here(me.root.position) || xmasMarket.here(me.root.position))) || interior, i = hp?.vendors?.findIndex((v) => v.stall === product.stall);
  return i >= 0 ? hp.vendorNpcs?.[i] : null;
}
// What a bought thing becomes in your hand.
const SHOP_ICON = { ramyeon: '🍜', egg: '🥚', picnicmat: '🧺', frisbee: '🥏', notebook: '📓', pen: '🖊️', candle: '🕯️', bottle: '🧴', jar: '🫙', lipstick: '💄', plush: '🧸', tote: '👜', scarf: '🧣', samgak: '🍙', milk: '🥛', bread: '🥐', cup: '🥤' };
// Ordering at the counter: META COFFEE and the bar from the clerk, a club
// from its bartender. Coffee refills your stamina when you sip it.
const COUNTER_ORDER = { en: 'Order', ko: '주문하기', ja: '注文する', zh: '点单', es: 'Pedir', ar: 'اطلب', vi: 'Gọi món', fr: 'Commander', pt: "Pedir", th: 'สั่ง', id: 'Pesan' };
function orderAtCounter(p) {
  const st = interior?.store;
  if (!st || !(st.takeaway || st.category === 'cafe' || st.category === 'bar' || st.category === 'club') || !st.products?.length) return null;
  const who = st.category === 'club' ? barkeep : clerk;
  return who && Math.hypot(p.x - who.ch.root.position.x, p.z - who.ch.root.position.z) < (st.category === 'club' ? 3.4 : 2.6) ? who : null; // (over the club's wide bar)
}
const counterUi = new CounterUI({
  root: $('counter-panel'),
  canGift: () => peopleHere().length > 0,
  onGift: (store, product) => startGift(store, product),
  onBuy: (store, product, coins) => {
    if (product.ingredient) { buyIngredient(product, coins); counterUi.render(shopToastText); return false; } // (stays open to buy more)
    if (itemSoon(store, product) || !handReady()) return false;
    if (!wallet.spend(coins, { name: product.name, at: store?.name })) { if (!wallet.justDeclined) counterUi.render(fmt(L(DINE_TEXT.poor), { n: coins })); return false; }
    holdNew({ kind: heldFor(product, store), sips: COFFEE_SIPS, name: localName(product.name, 'en') });
    recordFood(store, product, true);
    const who = store.category === 'club' ? barkeep : clerk;
    who && say(who, $('labels'), ['맛있게 드세요!', 'masitge deuseyo!', t('coffee.enjoy')]);
    shop.toast(t('coffee.got', { name: localName(product.name, getLanguage()) }));
    return true;
  },
});

// Pets wait outside shops and other rooms: only the outdoor "rooms" (the Han
// River parks, the theme park, the Namsan slope) and the street have them.
const petIndoors = () => mode === 'store' && !(interior?.hanRiver || interior?.themepark || interior?.lawns);
// Where pets may not go in this room: the bumper car rink in Modu Land.
const PARK_FENCES = [RINK_FENCE];
const petFences = () => (mode === 'store' && interior?.bumper ? PARK_FENCES : null);
// My pet: adopt, walk, clean up after it (src/game/pet-care.js).
const petCare = createPetCare({
  get me() { return me; }, get scene() { return scene; }, get activeScene() { return activeScene; },
  get mode() { return mode; }, get riding() { return riding; }, get seated() { return seated; },
  get sleigh() { return !!garage.rideSpec().body; }, // (the Christmas sleigh: the pet pulls it)
  get indoors() { return petIndoors(); },
  get aboard() { return !!(seoulDal.busy || boatTaxi.busy || namsanCable.busy || ride); }, // (Seoul Dal, a boat taxi, the cable car, a park ride)
  get fences() { return petFences(); },
  get clerk() { return clerk; }, get inventory() { return inventory; }, get wallet() { return wallet; },
  get shop() { return shop; }, get sfx() { return sfx; },
  groundY: (x, z) => streetY(x, z), // (on a hill the pet stands on the ground where it is, not at your height: it sank into Bukhansan's slopes)
  clearAction: () => { action = STALE; }, refreshQuestChip, refreshItems, refreshWallet,
  onPetBond: (id, kind) => petBond().then((b) => b.add(id, kind), () => {}),
});
const { setPet, adoptPet, nearestPoop, cleanPoop, updatePet } = petCare;

// Something in my hand (a META COFFEE cup): tap Drink to sip; the cup is gone
// when it's finished. Saved, so a half-drunk coffee survives a reload.
// The quest chip can be folded down to its icon (tap it).
const QUEST_FOLD_KEY = 'mk.questFold';
let questFolded = (() => { try { return localStorage.getItem(QUEST_FOLD_KEY) === '1'; } catch { return false; } })();
// Perfume (core/perfume.js): bought in a perfume shop, kept in the bag, and
// sprayed from the hand. A spray lasts 3 minutes; meanwhile a small effect of
// that perfume pops up next to you every ~7 seconds, and others nearby see it
// too (one short id in the state we already send, no extra messages).
const scent = new Scent(localStorage, (id) => perfumes.has(id));
let myScent = scent.active();
const scentFx = new ScentFx();
let myPuffIn = 1;
// Spray one (from the hand, or entry i of the wardrobe).
function sprayPerfume(i = -1) {
  const e = i >= 0 ? bag.vanityList()[i] : held;
  const keep = (rest) => (i >= 0 ? bag.setVanity(i, rest) : setHeld(rest));
  const pf = perfumes.get(e?.p);
  if (!pf) { keep(null); return; }
  me.play('clap'); // lift the bottle
  sfx.pop?.();
  scent.spray(pf.product.id);
  myScent = pf.product.id;
  const p = me.root.position;
  scentFx.attach(activeScene);
  scentFx.puff(p.x, p.y, p.z, pf.fx, true);
  myPuffIn = nextPuff();
  showBubble(myLabel, $('labels'), '🧴 ' + localName(pf.product.name, getLanguage()), 2500);
  const sprays = e.sips - 1;
  const name = localName(pf.product.name, getLanguage());
  if (sprays <= 0) { keep(null); shop.toast(fmt(L(PERFUME_TEXT.last), { name })); }
  else { keep({ ...e, sips: sprays }); shop.toast(fmt(L(PERFUME_TEXT.sprayed), { name, n: sprays })); }
  lastSent = null; // others see the scent at once
}
// Shops with "clerkRoams" (the big perfume houses): the clerk walks from
// display to display, pauses there, and greets visitors who come close.
const CLERK_HI = [['어서 오세요!', 'eoseo oseyo', 'Welcome!'], ['천천히 둘러보세요.', 'cheoncheonhi dulleoboseyo.', 'Take your time and look around.'], ['시향해 보시겠어요?', 'sihyang-hae bosigesseoyo?', 'Would you like to try a tester?']];
const roam = { to: null, wait: 2, hiAt: 0, last: -1 };
function roamClerk(dt, p) {
  const r = clerk.ch.root.position;
  const now = performance.now();
  if (Math.hypot(p.x - r.x, p.z - r.z) < 2.4 && now - roam.hiAt > 20000) { // say hi, face them
    roam.hiAt = now;
    roam.wait = Math.max(roam.wait, 2.5);
    roam.to = null;
    clerk.ch.root.rotation.y = Math.atan2(p.x - r.x, p.z - r.z);
    say(clerk, $('labels'), CLERK_HI[Math.floor(Math.random() * CLERK_HI.length)]);
  }
  if (roam.wait > 0) { roam.wait -= dt; return 0; }
  if (!roam.to) {
    const spots = interior.products;
    if (!spots?.length) return 0;
    let k = Math.floor(Math.random() * spots.length);
    if (k === roam.last) k = (k + 1) % spots.length; // somewhere new each time
    roam.last = k;
    const s = spots[k].pos;
    roam.to = { x: s.x, z: s.z };
  }
  const dx = roam.to.x - r.x, dz = roam.to.z - r.z, dist = Math.hypot(dx, dz);
  if (dist < 0.15) { roam.to = null; roam.wait = 3 + Math.random() * 3; return 0; }
  const step = Math.min(dist, dt * 1.1);
  r.x += (dx / dist) * step; r.z += (dz / dist) * step;
  clerk.ch.root.rotation.y = Math.atan2(dx, dz);
  return 0.35;
}
// Someone in the same shop tried a tester: a burst and the name next to them.
let lastSniffSent = 0;
const sniffSeen = new Map(); // remote id -> time of their last tester
function onPeerSniff(id, pid) {
  const pf = perfumes.get(pid), o = others.players.get(id);
  if (!pf || !o || o.hidden || !interior || safety.isBlocked(id, others.nameOf(id))) return;
  const now = performance.now();
  if (now - (sniffSeen.get(id) || 0) < 1500) return; // too many: skip
  sniffSeen.set(id, now);
  const r = o.ch.root.position;
  scentFx.attach(activeScene);
  scentFx.puff(r.x, r.y, r.z, pf.fx, true);
  showBubble(o, $('labels'), '👃 ' + localName(pf.product.name, getLanguage()), 2500);
}
// Every frame: my puffs, and those of people near the camera who wear one.
const scentSeen = new Map(); // remote id -> { sc, puffIn }
function updateScents(dt) {
  scentFx.attach(activeScene);
  const now = Date.now();
  if (myScent && !scent.active(now)) { shop.toast(myScent === STINK_ID ? t('ginkgo.gone') : L(PERFUME_TEXT.gone)); myScent = null; lastSent = null; }
  if (myScent && (myPuffIn -= dt) <= 0) {
    myPuffIn = nextPuff();
    const p = me.root.position;
    scentFx.puff(p.x, p.y, p.z, perfumes.get(myScent)?.fx);
  }
  for (const [id, o] of others.players) {
    const sc = !o.hidden && perfumes.has(o.target?.sc) ? o.target.sc : null;
    let seen = scentSeen.get(id);
    if (!sc) { if (seen) scentSeen.delete(id); continue; }
    const r = o.ch.root.position;
    const near = camera.position.distanceTo(r) < PUFF_NEAR;
    if (!seen || seen.sc !== sc) { // they just sprayed: show the name and a burst
      seen = { sc, puffIn: nextPuff() };
      scentSeen.set(id, seen);
      if (near) {
        scentFx.puff(r.x, r.y, r.z, perfumes.get(sc).fx, true);
        showBubble(o, $('labels'), (perfumes.get(sc).icon || '🧴') + ' ' + localName(perfumes.get(sc).product.name, getLanguage()), 2500);
      }
      continue;
    }
    if ((seen.puffIn -= dt) <= 0) {
      seen.puffIn = nextPuff();
      if (near) scentFx.puff(r.x, r.y, r.z, perfumes.get(sc).fx);
    }
  }
  for (const id of scentSeen.keys()) if (!others.players.has(id)) scentSeen.delete(id);
  scentFx.update(dt);
  runwayWords.update(dt);
  runwayPoseTick(dt);
  for (const [root, t0] of wobbles) {
    const t = t0 + dt;
    root.rotation.z = wobbleAt(t);
    if (t >= WOBBLE_S) { root.rotation.z = 0; wobbles.delete(root); } else wobbles.set(root, t);
  }
}
// The Curve Runway's reactions (core/runway-fx.js), on me or on someone in
// the room: a sparkle (perfect), a twinkle (close) or a wobble and "!" (miss),
// and the pose's word over the head.
const runwayWords = new WordFx();
const wobbles = new Map(); // character root → seconds into its wobble
function runwayReact(root, tier, word) {
  if (!root || mode !== 'store') return;
  const { x, y, z } = root.position;
  scentFx.attach(activeScene);
  runwayWords.attach(activeScene);
  if (tier === 'p') scentFx.puff(x, y, z, pickPerfect(), true);
  else if (tier === 'g') scentFx.puff(x, y, z, GOOD_FX, false);
  else { wobbles.set(root, 0); runwayWords.pop(x + 0.45, y + 1.5, z, '!', '#ff6b6b', true); }
  if (word) runwayWords.pop(x, y + 2.3, z, L(RUNWAY_WORDS[word]), wordColor(word)); // each word its own colour
}
// A photo pose (core/runway-poses.js) on me or on someone in the room: an
// emote clip, or bone offsets held for a moment. (The spin is main.js's
// runwayStep on me; others are seen turning through their updates.)
const runwayPosing = new Map(); // character → { id, t }
function runwayPose(ch, id) {
  const kind = poseKind(id);
  if (!ch || !kind) return;
  if (kind === 'clip') { ch.play(id); return; }
  if (kind !== 'moves') return;
  const st = { id, t: 0 };
  runwayPosing.set(ch, st);
  ch.setMoves?.(() => poseAt(st.id, st.t));
}
function runwayPoseTick(dt) {
  for (const [ch, st] of runwayPosing) {
    st.t += dt;
    if (st.t >= POSE_S) { ch.setMoves?.(null); runwayPosing.delete(ch); }
  }
}
// Lipstick (game/lipstick.js): bought at a lip shop, put on from the hand.
const lipstick = createLipstick({
  get me() { return me; }, get shop() { return shop; }, get sfx() { return sfx; }, get wallet() { return wallet; },
  get interior() { return interior; }, get bag() { return bag; }, get myLook() { return myLook; },
  refreshWallet: () => refreshWallet(), setLook: (l) => { myLook = { ...l }; setLook(myLook); }, saveLook: (l) => saveLook(l),
  showBubble: (text) => showBubble(myLabel, $('labels'), text, 2500),
  openBeauty: (e) => { bagUi.hide(); styleUi.showBeauty(e); },
});
const HELD_KEY = 'mk.held';
// The bag (core/bag.js): books, drinks and the umbrella you carry but don't
// hold in your hand. 20 slots for now.
const bag = new Bag(localStorage, { isBook: (id) => !!bookById(id), maxSips: COFFEE_SIPS, isPerfume: (id) => perfumes.has(id), maxSprays: SPRAYS });
const framed = new FramedStore(); // the album photos I put in frames (core/photo-frames.js)
const photoBase = () => (cloud.cfg?.url ? `${cloud.cfg.url}/storage/v1/object/public/photos/` : ''); // (where the album's pictures are)
const photos = new PhotoStore(); // ride photos, the pictures the bag's photo entries point at (core/ride-photos.js)
photos.follow(bag);
let held = (() => {
  try {
    const h = JSON.parse(localStorage.getItem(HELD_KEY) || 'null');
    if (h?.kind === 'book') return bookById(h.book) ? { kind: 'book', book: h.book } : null;
    if (h?.kind === 'gift') return giftEntry(h);
    if (h?.kind === 'duckmold') return { kind: 'duckmold' };
    if (h?.kind === 'balloon') return restoreBalloon(h); // (Modu Land's clown; gone once its air is out)
    if (isStick(h?.kind)) return stickEntry(h);
    if (h?.kind === 'bait') return baitEntry(h);
    if (h?.kind === 'camera') return cameraEntry(h);
    if (h?.kind === 'perfume') return perfumes.has(h.p) && h.sips > 0 ? { kind: 'perfume', p: h.p, sips: Math.min(SPRAYS, h.sips | 0), name: String(h.name || '').slice(0, 60) } : null;
    return h && HELD_KINDS.includes(h.kind) && h.sips > 0 ? { kind: h.kind, sips: Math.min(COFFEE_SIPS, h.sips | 0), name: String(h.name || '').slice(0, 40), ...(h.ramen && h.kind === 'food' ? { ramen: true } : {}), ...(h.kind === 'food' && SNACKS.includes(h.snack) ? { snack: h.snack } : {}) } : null;
  } catch { return null; }
})();
// A fishing rod while the fishing panel is open shows instead of the cup.
let rodOut = false;
const rodSkins = new RodSkins();
// Fishing bait (game/fish-bait.js): bought at the bait stall, put on the hook from the hand.
const fishBait = createFishBait({
  root: $('bait-panel'), cloud, get wallet() { return wallet; }, bag, toast: (m) => shop.toast(m), refreshWallet: () => refreshWallet(),
  get me() { return me; }, get sfx() { return sfx; }, showBubble: (text) => showBubble(myLabel, $('labels'), text, 2500),
});
// Cameras (game/camera-kit.js): hold one and look through its viewfinder; film, the counter and the album load when used.
const cameraKit = createCameraKit({
  cloud, get wallet() { return wallet; }, bag, get held() { return held; }, setHeld: (h) => setHeld(h), toast: (m) => shop.toast(m), refreshWallet: () => refreshWallet(),
  get sfx() { return sfx; }, get me() { return me; }, hud: $('hud'), panels: $('wallet-panel').parentElement, renderer, camera, canvas,
  renderScenes: () => renderScenes(), get firstPerson() { return firstPerson; }, storeName: () => interior?.store.name,
  friends: async () => chat.friendBackend?.list(), self: () => ({ uid: myId, name: nickname }), send: (m) => net.sendEmote(m), operator: () => isOperatorName(nickname), gave: (uid, r) => chat.photoGiven(uid, r), // (a photo to a friend; the flash others see; an operator's roll is developed at once)
  framed, frames: { FRAMES, parseFramed }, get inventory() { return inventory; }, reframe: (from, to) => decorGame.reframe(from, to), setPhotoSrc: (k, src) => setFramedSrc(k, src), // (a photo into a frame: core/photo-frames.js)
});
// Making cooked dishes tastier (upgrades, game/dish-upgrade.js) in any cooking class's kitchen.
const dishUpgrade = createDishUpgrade({
  root: $('upgrade-panel'), cloud, bag, toast: (m) => shop.toast(m), get me() { return me; }, get sfx() { return sfx; },
  myName: () => nickname, describe: (e) => describeEntry(e), onChange: () => { if (!$('bag-panel').hidden) bagUi.render(); },
});
// (bag goods such as a frisbee or a picnic mat are held as themselves, not in a shopping bag)
// The errand chip needs places made further down (open parks, guides,
// storefront doors); until it is set up, a cup restored from the save in
// setHeld below must not draw it (a finished errand + a held drink broke the
// load: "openParkHere is not a function", then every message from others).
let questChipReady = false;
const heldKind = () => (rodOut ? baitedRod(rodKind(rodSkins.equipped), interior?.arctic ? null : fishBait.fishing.bait?.id) : held?.kind === 'gift' ? giftKind(held) : held?.snack ? 'food:' + held.snack : isStick(held?.kind) ? held.kind + ':' + held.c : held?.kind === 'bait' ? 'bait:' + held.b : cameraHeld(held) || balloonKind(held) || held?.kind || (currentLook?.toy ? 'gift:' + currentLook.toy : null)); // (a free hand: the level reward carried in it, core/level-rewards.js)
function setHeld(h) {
  held = h;
  try { if (h) localStorage.setItem(HELD_KEY, JSON.stringify(h)); else localStorage.removeItem(HELD_KEY); } catch { /* storage blocked */ }
  me.setHeld(heldKind());
  $('drink-btn').hidden = !h || h.kind === 'gift' || h.kind === 'duckmold' || h.kind === 'balloon'; // a shopping bag is just carried (the duck maker works with E)
  $('stow-btn').hidden = !h || h.kind === 'balloon'; // (a balloon won't fit in the bag)
  const cupIco = $('drink-btn').querySelector('span');
  cupIco.textContent = h?.kind === 'book' ? '📖' : h?.kind === 'food' ? '🥡' : h?.kind === 'glass' ? '🍹' : h?.kind === 'perfume' ? '🧴' : isStick(h?.kind) ? lipstick.icon(h.kind) : h?.kind === 'bait' ? '🪱' : h?.kind === 'camera' ? '📷' : '☕';
  $('drink-btn').classList.toggle('cup', cupIco.textContent === '☕'); // (then the cup picture: style.css)
  $('drink-btn').querySelector('small').textContent = h?.kind === 'food' ? L(DINE_TEXT.eat) : h?.kind === 'perfume' ? L(PERFUME_TEXT.spray) : isStick(h?.kind) ? lipstick.label() : h?.kind === 'bait' ? fishBait.label() : h?.kind === 'camera' ? cameraKit.label() : t(h?.kind === 'book' ? 'book.read' : 'coffee.drink');
  lastSent = null; // others see it on the next update
  refreshQuestChip();
}
function drink() {
  if (!held) return;
  if (held.kind === 'book') { // read it, sitting down
    if (seated) bookUi.read(held.book);
    else shop.toast(t('book.sitToRead'));
    return;
  }
  if (held.kind === 'perfume') { sprayPerfume(); return; }
  if (isStick(held.kind)) { setHeld(lipstick.apply(held)); return; }
  if (held.kind === 'bait') { setHeld(fishBait.apply(held)); return; }
  if (held.kind === 'camera') { cameraKit.use(); return; } // (look through it: game/camera.js)
  if (held.ramen && !seated?.parasol) { shop.toast(L(INGREDIENT_TEXT.sit)); return; } // Han River ramen: at a parasol table
  me.play('clap'); // the "use item" move: lift the cup
  sfx.pop?.();
  if (held.kind === 'coffee' || held.kind === 'glass') { // any drink: full stamina, and it stays full for 3 minutes
    const fresh = performance.now() > stamina.boostUntil - DRINK_BOOST_MS + 5000;
    stamina.v = 1; stamina.tired = false; stamina.rest = 0;
    stamina.boostUntil = performance.now() + DRINK_BOOST_MS;
    if (fresh) setTimeout(() => shop.toast(L(DRINK_TEXT.boost)), 1700);
  }
  const sips = held.sips - 1;
  const food = held.kind === 'food';
  if (sips <= 0) { setHeld(null); shop.toast(food ? L(DINE_TEXT.finished) : t('coffee.finished')); }
  else { setHeld({ ...held, sips }); shop.toast(food ? fmt(L(DINE_TEXT.bite), { n: sips }) : t('coffee.sip', { n: sips })); }
}
$('drink-btn').onclick = drink;

// Umbrella (from the convenience store): outdoors on foot when it rains or
// snows, its ☂️ button opens it (game/umbrella.js). Rain and snow slow walking and cycling a little;
// the umbrella keeps most of that off on foot.
const UMB_KEY = 'mk.umbrella';
// The umbrella lives in the bag (it used to be a flag of its own: move it in).
try {
  if (localStorage.getItem(UMB_KEY)) { bag.add({ kind: 'umbrella' }); localStorage.removeItem(UMB_KEY); }
} catch { /* storage blocked */ }
const umbrella = createUmbrella({
  bag, wet: () => WET.has(weather.kind),
  can: () => (outdoors() || botanic.underSky) && !riding && !(seated && (seated.parasol || seated.lie || seated.bumper != null || seated.duck != null)) && WET.has(weather.kind), // (on a Han River park's lawn too)
});
const hasUmbrella = (product) => umbrella.has(product?.style);
let umbrellaUp = null; // the open one's style (set once a frame by umbrella.update())
const umbrellaOpen = () => umbrellaUp;
const wxSpeed = () => (mode !== 'street' || isCar(riding) ? 1 : weatherSpeed(weather.kind, { bike: !!riding, umbrella: umbrellaOpen() }));
function buyUmbrella(product) {
  if (hasUmbrella(product)) return;
  if (bag.full) { shop.toast(fmt(L(BAG_TEXT.full), { cap: bag.cap })); return; }
  const cost = product.coins || 5000;
  if (!wallet.spend(cost, { name: product.name, at: interior?.store.name })) { shop.toast(t('pet.noCoins', { n: cost - wallet.coins })); return; }
  bag.add(umbrellaId(product.style) === 'blue' ? { kind: 'umbrella' } : { kind: 'umbrella', u: product.style });
  umbrella.choose(product.style); // (the new one is the one you use)
  refreshWallet();
  shop.toast(L(UMB_TEXT.bought));
  shop.openProduct(product); // the button now says you have one
}
if (held) setHeld(held); else me.setHeld(heldKind());
if (held?.kind === 'book') bag.removeKind('book'); // one library book out at a time: the one in hand

// Put what's in my hand into the bag, and take things back out.
const UMB_DESC = { en: 'Outdoors in rain or snow, tap ☂️ to open it.', ko: '밖에서 비나 눈이 오면 ☂️ 버튼으로 펴요.', ja: '外で雨や雪のとき、☂️ で開きます。', zh: '在外面下雨或下雪时，点 ☂️ 撑开。' };
const BOOK_DESC = { en: 'Hold it and sit down to read.', ko: '손에 들고 앉으면 읽을 수 있어요.', ja: '手に持って座ると読めます。', zh: '拿在手上坐下就能读。' };
const DRINK_DESC = { en: '{n} sips left.', ko: '{n}모금 남았어요.', ja: '残り{n}口。', zh: '还剩{n}口。' };
function describeEntry(e) {
  if (e.kind === 'umbrella') { const u = UMBRELLAS[umbrellaId(e.u)]; return { emoji: u.emoji, name: L(u.name), desc: L(UMB_DESC), canHold: false }; }
  if (e.kind === 'duckmold') return { emoji: '🦆', name: L(SNOW_LABELS.moldName), desc: L(SNOW_LABELS.moldDesc), canHold: true };
  if (e.kind === 'ginkgo') return describeNuts(e, t);
  if (e.kind === 'book') {
    const b = bookById(e.book);
    return { emoji: b?.icon || '📖', name: b ? localName(b.title, getLanguage()) : e.book, desc: L(BOOK_DESC), canHold: true };
  }
  if (e.kind === 'food') return { emoji: '🥡', name: localName(goodsName(e.name), getLanguage()) || e.name || 'Takeout', desc: fmt(L(DINE_TEXT.boxDesc), { n: e.sips }), canHold: true };
  if (e.kind === 'gift') { const name = localName(goodsName(e.name), getLanguage()) || e.name; return { emoji: e.icon || '🛍️', name: name || 'Shopping bag', desc: fmt(L(GOODS_TEXT.gift), { name: name || '' }), canHold: true }; } // (its name in the language in use: core/goods-names.js)
  if (isStick(e.kind)) return lipstick.describe(e);
  if (e.kind === 'bait') return fishBait.describe(e);
  if (e.kind === 'camera' || e.kind === 'film') return cameraKit.describe(e);
  if (e.kind === 'wrap' || e.kind === 'letter') return wrapGifts.describe(e); // (a wrapped gift, letter paper)
  if (e.kind === 'photo') { const p = photos.get(e.ph); return { emoji: '🎞️', name: t('photo.name'), desc: t('photo.desc', { date: p ? new Date(p.at).toLocaleDateString() : '' }), canHold: false, img: p?.src }; } // (a ride photo: game/ride-photo.js)
  if (e.kind === 'perfume') {
    const pf = perfumes.get(e.p);
    return { emoji: '🧴', name: pf ? localName(pf.product.name, getLanguage()) : e.name, desc: fmt(L(PERFUME_TEXT.desc), { style: L(STYLES[pf?.style] || STYLES.simple), n: e.sips }), canHold: true };
  }
  return { emoji: e.kind === 'glass' ? '🍹' : '☕', name: localName(goodsName(e.name), getLanguage()) || e.name || 'Coffee', desc: fmt(L(DRINK_DESC), { n: e.sips }), canHold: true };
}
function stowHeld() {
  if (!held) return;
  if (!bag.add(held)) { shop.toast(fmt(L(BAG_TEXT.full), bag.slotsFor(held))); return; }
  const cosmetic = isCosmetic(held), name = describeEntry(held).name, slots = bag.slotsFor(held); // (a dish: the food bag)
  setHeld(null);
  sfx.pop?.();
  shop.toast(cosmetic ? fmt(L(BAG_TEXT.toCloset), { name }) : fmt(L(BAG_TEXT.stored), slots));
}
// Taking something new in your hand puts what you were holding into the bag
// (it used to just vanish). Only when the bag is full do we ask first, since
// then the old thing would be thrown away.
function handReady() {
  if (!held || !bag.fullFor(held)) return true; // (perfume and lipstick go to the wardrobe, dishes to the food bag)
  return confirm(fmt(L(BAG_TEXT.fullSwap), { name: describeEntry(held).name, cap: bag.slotsFor(held).cap }));
}
function holdNew(h) {
  const old = held;
  if (old && bag.add(old)) {
    const name = describeEntry(old).name;
    setTimeout(() => shop.toast(isCosmetic(old) ? fmt(L(BAG_TEXT.toCloset), { name }) : fmt(L(BAG_TEXT.autoStow), { name, ...bag.slotsFor(old) })), 1800);
  }
  setHeld(h);
}
$('stow-btn').onclick = stowHeld;
$('stow-btn').querySelector('small').textContent = L(BAG_TEXT.put);
// Hold on to the collection's nodes now: the bag panel re-renders its children,
// so they can't be looked up by id once another tab has been shown.
itemEl('wallet-items-title'); itemEl('wallet-items');
const bagUi = new BagUI({
  root: $('bag-panel'),
  bag,
  describe: describeEntry,
  holding: () => !!held,
  onHold: (i) => {
    const e = held ? bag.swap(i, held) : bag.take(i);
    if (e) setHeld(e);
  },
  onDrop: (i) => bag.take(i),
  more: (e, done, redraw) => (e.kind === 'umbrella' ? umbrella.actions(e, redraw) : e.kind === 'camera' || e.kind === 'film' ? cameraKit.actions(e, done, redraw) : wrapGifts?.actions(e, done, redraw) || []),
  seasoning: () => dishUpgrade.seasoning(), // 🧂 in the food tab
  extra: () => {
    refreshItems();
    itemEl('wallet-items-title').querySelector('.bag-owned').textContent = L(BAG_TEXT.owned);
    return [itemEl('wallet-items-title'), itemEl('wallet-items')];
  },
  rides: () => {
    const count = garage.s.own.length + rideChoice.big().length;
    return count > 1 ? { count, nodes: [rideList({
      garage, choice: rideChoice, L, t, fmt, riding: () => riding, toast: (m) => shop.toast(m), pop: () => sfx.pop?.(),
      ride: (kind) => (riding === kind ? applyRide() : setRiding(kind)), redraw: () => { if (!$('bag-panel').hidden) bagUi.render(); },
    })] } : null;
  },
});
// 🪞 Style (Yozi 2026-12-09): clothes, perfume and makeup in a window of
// their own, next to the bag, laid out like the start screen's character
// maker: you turning at the top (game/style-preview.js, loaded the first
// time it opens), the wardrobe under it.
const styleUi = new BagUI({
  root: $('style-panel'),
  style: true,
  preview: lazyPanel(() => import('./game/style-preview.js').then(({ createStylePreview }) => createStylePreview({ look: () => currentLook }))),
  bag,
  describe: describeEntry,
  holding: () => !!held,
  // The wardrobe's perfume and lipsticks: use one right there, or hold it.
  vanity: {
    useLabel: (e) => (isStick(e.kind) ? lipstick.icon(e.kind) + ' ' + lipstick.label() : '🧴 ' + L(PERFUME_TEXT.spray)),
    onUse: (i) => {
      const e = bag.vanityList()[i];
      if (isStick(e?.kind)) bag.setVanity(i, lipstick.apply(e));
      else if (e) { styleUi.hide(); sprayPerfume(i); }
    },
    onHold: (i) => {
      const e = bag.vanityList()[i];
      if (!e || !handReady()) return;
      bag.setVanity(i, null);
      holdNew(e);
    },
    onDrop: (i) => bag.setVanity(i, null),
  },
  // The wardrobe, a grid like the bag's: a tap puts clothes on or takes them
  // off (trousers can only be swapped for another pair).
  closet: () => ({
    ids: inventory.list().filter(isClothes),
    describe: (id) => {
      const it = ITEMS[id];
      return { emoji: it.emoji, name: localName(it.name, getLanguage()), desc: localName(it.desc, getLanguage()) + (it.secs ? ' ' + t('timed.left', { d: timedWear.left(id) }) : ''), worn: it.wear ? isWorn(it, myLook) : myLook.tee === it.tee, kind: closetKind(it), price: it.price, color: closetColor(it), retired: RETIRED.has(id), wear: it.wear, tee: it.tee };
    },
    toggle: (id) => { const it = ITEMS[id]; if (it.wear) outfitAction(id, true); else { myLook = { ...myLook, tee: myLook.tee === it.tee ? null : it.tee }; saveLook(myLook); setLook(myLook); } }, // (a tap in the grid: on, or off again)
    // 🪞 Style's bottom row: how you look now (↩ goes back to it), and a random outfit from what you own.
    snapshot: () => ({ ...myLook }),
    // A hoodie's hood: 'up', 'down' or null (none). Putting it up takes off a hat that covers the head.
    hood: () => hoodOf(myLook),
    toggleHood: () => {
      const up = hoodOf(myLook) === 'down';
      myLook = { ...myLook, hoodDown: up ? null : true, ...(up && coversCrown(myLook.head) ? { head: null } : {}) };
      saveLook(myLook);
      setLook(myLook);
    },
    restore: (look) => { myLook = { ...look }; saveLook(myLook); setLook(myLook); },
    random: () => {
      const by = {};
      for (const id of inventory.list().filter(isClothes)) (by[closetKind(ITEMS[id])] ||= []).push(id);
      const dress = by.dress && (!by.top || Math.random() < 0.3); // (a dress, or a top with bottoms)
      const pick = (ids) => ids[Math.floor(Math.random() * ids.length)];
      for (const [k, ids] of Object.entries(by)) {
        if ((k === 'dress' && !dress) || ((k === 'top' || k === 'bottom') && dress)) continue;
        if (['hat', 'acc', 'bag'].includes(k) && Math.random() < 0.5) continue; // (extras only now and then)
        const id = pick(ids);
        const it = ITEMS[id];
        if (it.wear) { if (!isWorn(it, myLook)) outfitAction(id, true); } else myLook = { ...myLook, tee: it.tee };
      }
      saveLook(myLook);
      setLook(myLook);
    },
    actions: (id, redraw) => {
      const it = ITEMS[id];
      const w = document.createElement('button');
      if (it.wear) {
        const on = isWorn(it, myLook);
        w.className = 'chip' + (on ? ' on' : '');
        w.textContent = on ? (it.off ? '👕 ' + t('tee.off') : '✅ ' + L(BAG_TEXT.wearing)) : '✨ ' + t('tee.wear');
        w.disabled = on && !it.off;
        w.onclick = () => { outfitAction(id); redraw(); };
      } else { // a printed shirt
        const wearing = myLook.tee === it.tee;
        w.className = 'chip' + (wearing ? ' on' : '');
        w.textContent = '👕 ' + t(wearing ? 'tee.off' : 'tee.wear');
        w.onclick = () => {
          myLook = { ...myLook, tee: wearing ? null : it.tee };
          saveLook(myLook);
          setLook(myLook);
          redraw();
        };
      }
      return [w];
    },
  }),
});
$('bag-btn').onclick = () => { if (escapeRoom.loaded && escapeRoom.bag()) return; if ($('bag-panel').hidden) { styleUi.hide(); bagUi.show(); } else bagUi.hide(); }; // (in an escape game: that game's own bag)
bagUi.styleWin = styleUi; styleUi.bagWin = bagUi; // 🪞 Style is a tab of the bag (ui/bag-ui.js tabsRow): clothes, perfume and makeup
$('bag-btn').querySelector('small').textContent = L(BAG_TEXT.title);
$('keys-bag').textContent = L(BAG_TEXT.title);
onLanguageChange(() => {
  $('stow-btn').querySelector('small').textContent = L(BAG_TEXT.put);
  $('bag-btn').querySelector('small').textContent = L(BAG_TEXT.title);
  $('keys-bag').textContent = L(BAG_TEXT.title);
});

function setLook(look) {
  currentLook = look;
  styleMyTag(look);
  const old = me.root;
  me = createCharacter(look);
  me.root.position.copy(old.position);
  me.root.rotation.copy(old.rotation);
  me.setBike(riding, riding === 1 ? garage.rideSpec() : undefined, riding === 3 && isCar(others.kindOf(tandemDriver)));
  me.setHeld(heldKind());
  old.parent?.remove(old);
  activeScene.add(me.root);
  net.sendLook?.(look);
}
$('revert-look').onclick = () => {
  setLook(myLook);
  $('revert-look').hidden = true;
};

// The camera keeps its angle to the character (behind stays behind) unless
// camYaw says where it is. camVia: walking on from one frame into another
// (onto an open park's lawn, or off it): the camera and the way I'm walking
// carry over through that matrix instead of jumping.
function moveMeTo(targetScene, x, z, ry, camYaw = ry + cam.yaw - me.root.rotation.y, camVia = null) {
  me.root.parent?.remove(me.root);
  targetScene.add(me.root);
  me.root.position.set(x, 0, z);
  me.root.rotation.y = ry;
  lastSent = null; // teleport: tell others right away
  sendTimer = 0;
  teleports = (teleports + 1) % 100; // (others jump us there instead of sliding: core/players.js)
  if (camVia) {
    moveRef.yaw += camYaw - cam.yaw; // (a key held down keeps walking the same way)
    cam.yaw = camYaw;
    camera.position.applyMatrix4(camVia);
    return;
  }
  // A key held down keeps walking the same way as seen from the camera, not
  // the same way on the map: out of a station you'd walk back down the steps.
  moveRef.yaw += camYaw - cam.yaw;
  cam.yaw = camYaw;
  camera.position.set(x + Math.sin(cam.yaw) * cam.dist, 1 + cam.dist * 0.5, z + Math.cos(cam.yaw) * cam.dist);
}

// A shop's inside, built on the first visit and kept while it is one of the
// last few rooms visited (game/room-cache.js: phones drop the page when
// every room ever opened stays in memory).
const interiorCache = createRoomCache({
  max: lowSpec ? 4 : 10,
  build: (store) => {
    const built = interiorLoaded().buildInterior(store); // (enterStore and openParkRoom load it first)
    built.collision = new CollisionMap(built.colliders);
    if (built.zooHall) zooSounds.attach(built.zooHall); // (the Sea Animals hall's tanks call too)
    if (built.stations?.listening && listenBar === LISTEN_IDLE) listenBar = roomKit().createListeningBar(listenCtx); // the record café's listening bar
    if (built.pool && poolGame === POOL_IDLE) startPool(); // the pool hall: swimming, races and diving
    if (built.zooPark) (zooVisit === ZOO_IDLE ? startZooVisit() : zooVisit).adopt(built); // the zoo: its keeper, visitors, carts and feeding times
    built.setSignLang?.(signsTranslated ? getLanguage() : null);
    if (built.stations?.dartboards) built.dartPins = new (roomKit().DartPins)(built.scene, built.stations.dartboards);
    stampStands.addRoom(store.id, built.scene, built.floorAt); // stamp stands inside (the Namsan summit)
    return built;
  },
  // Kept: the room you're in, the park behind its haunted house or runway,
  // and the open-air parks the street shows.
  keep: (id) => id === interior?.store?.id || id === interior?.front?.parkFront?.store?.id || openParks.some((o) => o.item.store.id === id),
  shown: () => [scene],
  onDrop: (id) => stampStands.dropRoom(id),
});
const roomFor = (store) => interiorCache.room(store);
// Walking into a room not built yet: a game tip covers the build (game/tips.js).
const roomTips = createRoomTips({ $, enterStore: (it) => enterStore(it), built: (store) => !!interiorCache.get(store.id), shops: () => storefronts.items.map((i) => i.store) });
const walkOutOf = () => roomTips.pass(interior?.store, null, () => leaveStore()); // (a big room: a short cover on the way out)
// Textures not drawn for a minute leave the GPU (game/gpu-janitor.js): far
// districts and kept rooms stop holding a phone's memory.
const gpuJanitor = createGpuJanitor({ roots: () => [scene, ...[...interiorCache.values()].map((b) => b.scene)] });
let signsTranslated = false; // signs in the player's language (the signs button, below)
let clerk = null; // the clerk NPC in the shop you're in
let trainer = null; // the gym's trainer NPC
let barkeep = null; // a club's bartender
let areaGuide = null; // an Information Center's area guide (the clerk is the game guide)
const TRAINER_LOOK = { model: 'trainer', hair: 'black', skin: 'warm', shirt: 'charcoal' };
let trainerLine = -1;
// 숨 요가·필라테스: the instructor leads the class at the front; members
// already on some mats follow her, and someone is on a reformer or two.
let instructor = null;
let instructorLine = -1;
function talkToInstructor() {
  instructorLine = nextInstructorLine(instructorLine);
  say(instructor, $('labels'), INSTRUCTOR_LINES[instructorLine]);
  me.root.rotation.y = Math.atan2(instructor.ch.root.position.x - me.root.position.x, instructor.ch.root.position.z - me.root.position.z);
}
// A gym or studio spot you're using: where you stand (or lie, on a bench or
// a reformer) and where you get off again.
let gymSpot = null; // { x, z, back: [x, z] | null }
let gymLow = 0; // how far the camera looks below the usual point while working out
function useGymSpot(st, kind) {
  const at = st.lie || { x: st.x, z: st.z, ry: st.face ?? me.root.rotation.y };
  me.root.position.set(at.x, 0, at.z);
  me.root.rotation.y = at.ry;
  gymSpot = { x: at.x, z: at.z, back: st.lie ? [st.x, st.z] : null };
  // A view from behind and to the side, so the pose shows (from straight
  // behind, a lying pose was all machine; you can still drag the view).
  cam.yaw = at.ry + Math.PI + (st.lie ? 1.3 : 0.8);
  gymUi.show(kind);
}
function leaveGymSpot() {
  const s = gymSpot;
  gymSpot = null;
  if (gymUi.open) gymUi.close();
  if (s?.back && mode === 'store') me.root.position.set(s.back[0], 0, s.back[1]); // off the bench / reformer, beside it
}
let studioPose = ''; // the class's pose now (the instructor says each new one)
function updateStudio() {
  if (!interior?.studioNpcs) return;
  const pose = classPose(performance.now() / 1000);
  for (const o of interior.studioNpcs.class) o.ch.activity(pose);
  if (pose !== studioPose) {
    studioPose = pose;
    const p = YOGA_FLOW.find((q) => q.id === pose);
    if (instructor && p) showBubble(instructor, $('labels'), `${p.icon} ${L(p.name)}`, 2600);
  }
}
function talkToTrainer() {
  trainerLine = nextTrainerLine(trainerLine);
  const [ko, rom, en] = TRAINER_LINES[trainerLine];
  trainer.ch.play(trainerLine % 2 ? 'cheer' : 'clap');
  say(trainer, $('labels'), [ko, rom, en]);
  me.root.rotation.y = Math.atan2(trainer.ch.root.position.x - me.root.position.x, trainer.ch.root.position.z - me.root.position.z);
}
// Riding: your own bike (the 🚲 button), a tandem, a car, or a seat in someone's vehicle.
let riding = 0; // 0 walking, 1 bike, 2 tandem (driving), 3 a seat in someone's vehicle, 4 car (driving)
let tandemDriver = null; // id of the driver whose vehicle I'm riding in
let mySeat = 0; // my seat in their vehicle (see SEATS)
const passengers = new Map(); // seat -> id: people riding with me
let tandemInvite = null; // { from, name, seat, until }: someone offered me a ride
const rideRoom = () => interior?.zooPark || interior?.tandem; // (a room you can ride in: the zoo's carts, Seoul Forest's tandems)
const seatsOf = (kind) => SEATS[kind]?.length || 0;
const freeSeat = () => { for (let i = 0; i < seatsOf(riding); i++) if (!passengers.has(i)) return i; return -1; };
function setRiding(on) {
  const kind = on === true ? 1 : on || 0;
  if (riding === kind) return;
  if (kind && mode !== 'street' && !(rideRoom() && (kind === (interior.tandem ? 2 : CART) || kind === 3))) return; // (its own kind, and a seat in a friend's)
  if (kind && (seoulDal.busy || boatTaxi.busy)) return; // (not in Seoul Dal's gondola or on a boat)
  // Leaving a shared vehicle tells the others.
  for (const id of passengers.values()) net.sendEmote(tandemMsg('end', id));
  passengers.clear();
  if (riding === 3 && tandemDriver) {
    net.sendEmote(tandemMsg('leave', tandemDriver));
    // Step out beside the vehicle, onto free ground.
    const [fx, fz] = findFreeSpot(me.root.position.x + Math.cos(me.root.rotation.y) * 1.4, me.root.position.z - Math.sin(me.root.rotation.y) * 1.4);
    me.root.position.set(fx, 0, fz);
    tandemDriver = null;
  }
  if (isCar(riding)) {
    // Park and step out onto free ground beside the car.
    const ry = me.root.rotation.y;
    const [fx, fz] = findFreeSpot(me.root.position.x + Math.cos(ry) * 1.7, me.root.position.z - Math.sin(ry) * 1.7);
    me.root.position.set(fx, 0, fz);
  }
  riding = kind;
  me.setBike(kind, kind === 1 ? garage.rideSpec() : undefined, kind === 3 && isCar(others.kindOf(tandemDriver)));
  if (kind === 1 || kind === 2) missionEvent('bike');
  sendTimer = 0;
  action = STALE;
  $('bike-btn').classList.toggle('on', !!kind);
  $('bike-label').textContent = t(kind ? 'bike.offShort' : 'hud.bike');
}
// Riding together (tandem: 1 passenger; car: up to 5). The driver offers a
// ride to someone nearby; they tap Ride and sit in the offered seat, following
// the driver, who steers. Messages ride on the emote channel.
function onTandemMsg(from, { verb, target, seat }) {
  if (target !== myId) return;
  const name = others.nameOf(from) || '?';
  if (verb === 'invite' && !riding && (mode === 'street' || rideRoom())) {
    tandemInvite = { from, name, seat, until: performance.now() + 15000 };
    shop.toast(t('tandem.invited', { name }));
    action = STALE;
  } else if (verb === 'join') {
    const ok = (riding === 2 || isCar(riding) || riding === 5) && seat < seatsOf(riding) && !passengers.has(seat) && ![...passengers.values()].includes(from);
    if (ok) { passengers.set(seat, from); shop.toast(t('tandem.joined', { name })); action = STALE; }
    else net.sendEmote(tandemMsg('end', from)); // seat taken or not driving: say no
  } else if (verb === 'leave') {
    for (const [k, id] of passengers) if (id === from) { passengers.delete(k); shop.toast(t('tandem.left', { name })); action = STALE; }
  } else if (verb === 'end' && from === tandemDriver) {
    tandemGone(from);
  }
}
function tandemGone(id) {
  for (const [k, pid] of passengers) if (pid === id) { passengers.delete(k); action = STALE; }
  if (id === tandemDriver) { tandemDriver = null; riding = 3; setRiding(0); shop.toast(t('tandem.ended')); }
}
function hopOn(inv) {
  tandemInvite = null;
  const front = others.rootOf(inv.from);
  if (!front || (mode !== 'street' && !rideRoom())) return;
  setRiding(0);
  tandemDriver = inv.from;
  mySeat = inv.seat;
  setRiding(3);
  net.sendEmote(tandemMsg('join', inv.from, inv.seat));
}
// Items (saved on this device). A developer code in chat adds items.
const inventory = new Inventory();
// What I paid for clothes I bought myself: only those can be sold back at a
// second-hand shop (core/resale.js).
const receipts = new Receipts();
const giftReceipts = new GiftReceipts({ wallet: () => wallet }); // (core/gift-receipts.js; wallet is made below)
// Outfits are bought now. Players who already picked one at the start keep it.
try {
  if (!localStorage.getItem('mk.outfitGift')) {
    if (OUTFIT_ITEM(myLook.model)) inventory.add(OUTFIT_ITEM(myLook.model));
    localStorage.setItem('mk.outfitGift', '1');
  }
} catch { /* storage blocked */ }
if (String(myLook.model).startsWith('swim-')) { myLook = { ...myLook, model: 'basic' }; saveLook(myLook); setTimeout(() => setLook(myLook), 0); } // swimwear is only for the pool
if (OUTFIT_ITEM(myLook.model) && !isHanbokModel(myLook.model) && !inventory.has(OUTFIT_ITEM(myLook.model))) { myLook = { ...myLook, model: 'basic' }; saveLook(myLook); setTimeout(() => setLook(myLook), 0); }
// Clothes and accessory shops and the items list: buy (coins), wear, or
// take off. Buying puts it on right away.
function outfitAction(itemId, quiet = false) { // quiet: from the wardrobe, where you see it on you
  const it = ITEMS[itemId];
  if (!it?.wear) return;
  const hood = it.wear.model ? { hoodDown: null } : null; // (new clothes: their hood up)
  const on = isWorn(it, myLook);
  if (it.reward && !inventory.has(itemId)) return; // (a level reward is never bought)
  if (!inventory.has(itemId)) {
    const note = { name: it.name, at: interior?.store.name };
    if (!wallet.spend(it.price, note)) { shop.toast(t('pet.noCoins', { n: it.price - wallet.coins })); return; }
    inventory.add(itemId);
    receipts.record(itemId, it.price, wallet.lastOp, note);
    timedWear.bought(itemId);
    refreshWallet();
    sfx.pop?.();
    myLook = { ...myLook, ...it.wear, ...hood };
    shop.toast(L(it.outfit ? OUTFIT_TEXT.bought : OUTFIT_TEXT.boughtThing));
  } else if (on) {
    if (!it.off) return; // trousers: swap them for another pair instead
    myLook = { ...myLook, ...it.off };
    if (!quiet) shop.toast(L(it.outfit ? OUTFIT_TEXT.off : OUTFIT_TEXT.offThing));
  } else {
    myLook = { ...myLook, ...it.wear, ...hood };
    if (!quiet) shop.toast(L(OUTFIT_TEXT.on));
  }
  saveLook(myLook);
  setLook(myLook);
}
// Hanbok rental by Gyeongbokgung. (game/hanbok-rental.js)
const hanbokRental = createHanbokRental({
  get myLook() { return myLook; }, set myLook(v) { myLook = v; }, get wallet() { return wallet; },
  get interior() { return interior; }, get sfx() { return sfx; }, get currentLook() { return currentLook; },
  $, refreshWallet, setLook, shop,
});
const { rentHanbok } = hanbokRental;
// The jjimjilbang's sheep towel goes back a game day after you walk out in it. (game/sauna-towel.js)
const saunaTowel = createSaunaTowel({
  get myLook() { return myLook; }, set myLook(v) { myLook = v; }, get mode() { return mode; }, get interior() { return interior; },
  setLook, shop,
});
// Limited-time clothes leave the closet when their days are up. (game/timed-wear.js)
const timedWear = createTimedWear({
  get myLook() { return myLook; }, set myLook(v) { myLook = v; },
  inventory, receipts, setLook, shop, refreshItems: () => refreshItems(),
  garage, reRide: () => { if (riding === 1) me.setBike(1, garage.rideSpec()); },
  timedHomeGone: () => { try { decorGame.timedGone(); } catch { /* (before the home code is made) */ } },
  petGone: (id) => { try { if (localStorage.getItem('mk.pet') === id) setPet(null); } catch { /* storage blocked */ } },
});
// Gifts for friends in the same shop, friends only. (game/gifts.js)
giftsGame = createGifts({
  get interior() { return interior; }, get subway() { return subway; }, get me() { return me; },
  get others() { return others; }, get wallet() { return wallet; }, get net() { return net; },
  get sfx() { return sfx; }, $, SHOP_ICON, bag, counterUi, giftUi, gifts, inventory, myId, perfumes,
  refreshItems, refreshWallet, safety, shop, storeData, giftReceipts, receipts, chat,
});
const { answerGift, onGiftMsg, canGift, startGift, peopleHere } = giftsGame;
wrapGifts = createWrapGifts({
  get interior() { return interior; }, get subway() { return subway; }, get me() { return me; },
  get others() { return others; }, get wallet() { return wallet; }, get net() { return net; }, get sfx() { return sfx; },
  bag, chat, gifts: giftsGame, inventory, receipts, giftReceipts, myId, safety, shop, storeData, refreshItems, refreshWallet,
});
// Seoul Bank: transfers to other players, operators only for now. (game/bank.js)
const bankGame = createBank({
  get interior() { return interior; }, get wallet() { return wallet; }, get sfx() { return sfx; },
  get nickname() { return nickname; }, cloud, shop, refreshWallet, peopleHere,
});
// Theme investing at 모두증권 (game/invest.js), downloaded when you walk into
// the desk or an operator types "/흐름".
const invest = lazyPanel(() => import('./game/invest.js').then(({ createInvest }) => createInvest({
  get interior() { return interior; }, get wallet() { return wallet; }, get sfx() { return sfx; }, cloud, shop, refreshWallet,
  get home() { return mode === 'store' ? decorGame.decor : null; }, // (the home computer)
})), { clerkLabel: () => '📈', actionLabel: () => '📈' });
// Modu Dance Academy (game/dance-academy.js): downloaded when you walk in.
// Operators only for now ("준비 중" for everyone else, Yozi 2026-12-10); the
// server says the same (dance_settings.ops_only, supabase/095_dance.sql).
const danceAcademyOpen = () => onlineOp || !!testRoom;
const danceAcademy = lazyPanel(() => import('./game/dance-academy.js').then(({ createDanceAcademy }) => createDanceAcademy({
  get interior() { return interior; }, get wallet() { return wallet; }, get sfx() { return sfx; }, get me() { return me; }, get clerk() { return clerk; }, get net() { return net; },
  cloud, refreshWallet, toast: (msg) => shop.toast(msg), pulse: () => clubPulse(), isOp: () => onlineOp || !!testRoom,
})));
// The fortune shops, Tojeong Bigyeol and Star Match (game/fortune.js):
// downloaded when you walk into one.
const fortune = lazyPanel(() => import('./game/fortune.js').then(({ createFortune }) => createFortune({
  $, get interior() { return interior; }, get wallet() { return wallet; }, get sfx() { return sfx; }, get me() { return me; }, get clerk() { return clerk; }, get others() { return others; },
  refreshWallet, toast: (msg) => shop.toast(msg), wave: () => clerk?.ch.wave(), stale: () => { action = STALE; },
  send: (msg) => net?.sendEmote(msg), blocked: (id, name) => safety.isBlocked(id, name),
  placeName: (id) => { const it = storefronts.get(id); return it ? localName(it.store.name, getLanguage()) : ''; }, guide: (id) => guideToPlace({ store: id }),
})), { action: () => null });
// Screen golf (game/screen-golf.js): nine virtual holes at a bay. Downloaded
// when you walk into a screen golf room.
const screenGolf = lazyPanel(() => import('./game/screen-golf.js').then(({ createScreenGolf }) => createScreenGolf({
  get interior() { return interior; }, get wallet() { return wallet; }, get sfx() { return sfx; }, get clerk() { return clerk; }, camera,
  toast: (msg) => shop.toast(msg),
})), { action: () => null, playing: false });
// Escape rooms (game/escape-room.js): the Euljiro basement. Downloaded when
// you walk into the escape café.
const escapeRoom = lazyPanel(() => import('./game/escape-room.js').then(({ createEscapeRoom }) => createEscapeRoom({
  get interior() { return interior; }, get wallet() { return wallet; }, get sfx() { return sfx; }, get music() { return music; }, get cam() { return cam; }, get me() { return me; }, get clerk() { return clerk; },
  cloud, renderer, restView: (on) => restView(on), refreshWallet, toast: (msg) => shop.toast(msg), isOp: () => onlineOp || !!testRoom,
  problem: createErrorSender((m) => cloud.reportError(m), 4), // (a tap a room refuses without a word: the operator's error list)
  get myLook() { return myLook; }, get currentLook() { return currentLook; }, setLook: (l) => setLook(l),
  get streetScene() { return scene; }, storefront: (id) => storefronts.get(id), enterStoreById: (id) => { const it = storefronts.get(id); if (it && mode === 'street') enterStore(it); }, // (a room that goes out to the street: the Moon of Seoul's van)
  give: (id) => givePrize(id), has: (id) => inventory.has(id), warp: (x, z, ry) => moveMeTo(activeScene, x, z, ry),
  peers: () => [...others.players.values()].filter((o) => !o.hidden).map((o) => ({ name: o.name, x: o.ch.root.position.x, z: o.ch.root.position.z })),
  myId, mates: () => [...others.players.values()].filter((o) => !o.hidden && !o.target?.zz).map((o) => ({ id: o.id, name: o.name, look: o.look, mq: o.target?.mq, root: o.ch.root, pet: o.pet?.root })), // (a team in a room with its own picture: where each looks)
  // Who I see in there: everyone at the desk, only my own team (key) once a game runs.
  netRoom(key) {
    const store = interior?.store;
    if (store?.workshop !== 'escape' || !lastJoin) return;
    const room = `${roomId}-${store.id}${key ? '-' + key : ''}`;
    if (lastJoin[0] !== room) joinRoom(room, lastJoin[1]);
  },
})), { action: () => null });
// The ride button: straight on what was chosen in the bag's Rides tab
// (game/ride-choice.js), tap again to get off. Cars go anywhere too, as the bikes do.
const rideChoice = createRideChoice({ garage, owns: (item) => inventory.has(item) });
$('bike-btn').onclick = () => setRiding(riding ? 0 : rideChoice.kind);
const gearBtn = createGearButton({ hud: $('hud'), gear, t, speed: () => (riding === 2 ? BIKE_BASIC : garage.speed()), can: () => mode === 'street' && (riding === 1 || riding === 2) && !inSkate, busy: () => spaceBusy(), ride: $('bike-btn'), leaves: () => (action === STALE ? undefined : /^(pick:)?bike-off/.test(action?.key)) });
onLanguageChange(() => { $('bike-label').textContent = t(riding ? 'bike.offShort' : 'hud.bike'); gearBtn.redraw(); });

function teacherLabel() { return L({ en: 'Teacher', ko: '선생님', ja: '先生', zh: '老师' }); }
const dayPasses = new DayPasses();
const rideTickets = new RideTickets({ pass: () => dayPasses.has('rides') }); // (Modu Land's 5-ride and Big 3 tickets)
let domeLoading = false;
// walkIn: stepping onto an open-air park from the street ({ x, z, ry, yaw } in
// the park's own metres): no door, no bell, the camera stays as it was.
function enterStore(item, walkIn = null) {
  // A Han River park laid on the street (game/han-parks.js) has no room:
  // asked to go in (a guide, a quest), you're just put on its path. (The
  // same for the night food carts: game/night-carts.js.)
  if (item.store.hanpark || item.store.carts) {
    if (mode !== 'street') leaveStore();
    moveMeTo(scene, item.door.x, item.door.z, me.root.rotation.y, cam.yaw);
    return;
  }
  // Sunny Villa's door after the homes were joined (homes.json movedTo): a
  // notice that your home is now at Modumodu Foret.
  if (item.store.movedTo) { shop.toast(t('home.moved'), 7000); return; }
  // A place closed for now (game/live-stage.js LIVE_CAFE_CLOSED): a note at the door.
  // (Not on the way back out of a room behind it: off the plane from Finland.)
  if (placeClosed(item.store) && (!item.store.until || interior?.front?.parkFront !== item)) {
    if (item.store.workshop === 'moduair') import('./game/arctic.js').then((m) => shop.toast('🔒 ' + L(m.ARCTIC_TEXT.closed), 6000)).catch(() => {});
    else shop.toast('🔒 ' + t(item.store.until ? 'xmas.over' : 'live.closed'), 6000);
    return;
  }
  // A home is the size of its level (core/home-stages.js): mine, or the
  // host's when visiting. A room built at another size is built again.
  if (item.store.category === 'home' && !item.homeSized) return decorGame.sizeHome(item).then((it) => {
    const old = interiorCache.get(it.store.id), dims = it.store.roomDims;
    if (old && (old.room.w !== dims.w || old.room.d !== dims.d) && interior?.store?.id !== it.store.id) interiorCache.drop(it.store.id);
    return enterStore(it, walkIn);
  });
  // Every room's code (core/interior.js) and the shops' product descriptions
  // (game/store-descs.js) come with the first one walked into; the returned
  // promise keeps the tip cover up meanwhile (game/tips.js).
  const rooms = interiorLoaded();
  if (!rooms || !storeDescs.ready()) {
    if (domeLoading) return;
    domeLoading = true;
    return Promise.all([loadInterior(), storeDescs.load()]).then(() => { domeLoading = false; return enterStore(item, walkIn); }).catch((e) => { domeLoading = false; console.warn('rooms', e); });
  }
  // Modu Ballpark: the stadium's code comes on the first visit.
  if (rooms.needsDome(item.store)) {
    if (domeLoading) return;
    domeLoading = true;
    return Promise.all([import('./core/dome.js'), ballparkCams.ready()]).then(([m]) => { rooms.setDomeBuilder(m.buildDome); domeLoading = false; return enterStore(item); }).catch((e) => { domeLoading = false; console.warn('dome', e); });
  }
  if (rooms.needsGocheok(item.store)) { // Gocheok Sky Dome: the hall, the show and its sound
    if (domeLoading) return;
    domeLoading = true;
    return Promise.all([import('./core/gocheok-hall.js'), gocheok.ready()]).then(([m]) => { rooms.setGocheokBuilder(m.buildGocheokHall); domeLoading = false; return enterStore(item); }).catch((e) => { domeLoading = false; console.warn('gocheok', e); });
  }
  // The zoo: its grounds and animals come on the first visit too.
  if (rooms.needsZoo(item.store)) {
    if (domeLoading) return;
    domeLoading = true;
    return import('./core/zoo-park.js').then((m) => { rooms.setZooBuilders(m); domeLoading = false; return enterStore(item, walkIn); }).catch((e) => { domeLoading = false; console.warn('zoo', e); });
  }
  // Seoul Botanic Park's garden and greenhouse, and Seoul Forest, too.
  if (rooms.needsGarden(item.store)) {
    if (domeLoading) return;
    domeLoading = true;
    return rooms.loadGarden(item.store).then(() => { domeLoading = false; return enterStore(item, walkIn); }).catch((e) => { domeLoading = false; console.warn('garden', e); });
  }
  // Modu Land: the park's models come on the first visit too.
  if (rooms.needsPark(item.store)) {
    if (domeLoading) return;
    domeLoading = true;
    return import('./core/themepark.js').then((m) => { rooms.setParkBuilder(m.buildThemePark); domeLoading = false; return enterStore(item, walkIn); }).catch((e) => { domeLoading = false; console.warn('park', e); });
  }
  if (item.store.workshop === 'bank') bankGame.checkNews(); // money sent to me while I was away
  if (item.store.workshop === 'invest' && !invest.loaded) return invest.ready().then(() => enterStore(item, walkIn), () => {}); // (its clerk's name)
  // The jjimjilbang and the pool: a day pass at the door (core/day-pass.js).
  const fee = dayPasses.feeFor(item.store);
  if (fee) {
    const name = DAY_PASS_TEXT[item.store.workshop];
    if (!dayPasses.enter(item.store, wallet, { name, at: item.store.name })) { shop.toast(fmt(L(DAY_PASS_TEXT.short), { name: L(name), n: fee })); return; }
    refreshWallet();
    shop.toast(fmt(L(DAY_PASS_TEXT.paid), { name: L(name), n: fee }));
  }
  setRiding(false);
  const metroRoom = (st) => st?.category === 'station' || st?.category === 'train';
  if (!metroRoom(item.store) && !walkIn) sfx.doorbell(); // automatic door sliding open (the subway has its own sounds)
  const store = item.store;
  const built = roomFor(store);
  built.dartPins?.clearAll(); // darts from an earlier visit (those people may be gone)
  if (mode === 'street') {
    doorCam = { ...cam };
    if (!store.open) cam.dist = everydayDist(); // (an open-air park goes on from the street: the view stays as it is)
  }
  interior = { ...built, store, front: item };
  mode = 'store';
  activeScene = built.scene;
  activeCollision = built.collision;
  if (walkIn) moveMeTo(built.scene, walkIn.x, walkIn.z, walkIn.ry, walkIn.yaw, walkIn.camVia);
  else {
    const entry = botanic.entry(item, built) || built.entry;
    if (entry) moveMeTo(built.scene, entry.x, entry.z, entry.ry); // (a room whose door isn't at its south side: the zoo)
    else moveMeTo(built.scene, built.exit.x, built.exit.z - 1.4, Math.PI);
  }
  if (built.zooPark) { zooVisit.showLabels(); if (!walkIn && !item.parkFront) zooVisit.welcome(); }
  if (!store.open) document.body.classList.add('in-store'); // (an open-air park keeps the street's buttons)
  shop.enterStore(store);
  $('guide').hidden = true;
  if (guide?.kind === 'store' && guide.id === store.id) clearGuide();
  { const goal = built.forest && todayPeople?.roomGoal(); if (goal) setGuide(goal); } // (a favour in Seoul Forest: the way goes on from the gate)
  if (built.clerk && !built.clerkNpc) {
    built.clerkNpc = makeNpc($('labels'), store.category === 'school' ? teacherLabel() : store.workshop === 'tarot' ? '🔮 ' + L(tarotGame().TAROT_TEXT.reader) : store.workshop === 'kimchi' ? '👵 ' + L(KIMCHI_TEXT.teacher) : store.workshop === 'kimchi-buy' ? '👵 ' + MARKET_L('boss') : ['japchae', 'kimbap', 'tteok', 'bibimbap'].includes(store.workshop) ? '👨‍🍳 ' + L(JAPCHAE_TEXT.teacher) : store.category === 'club' ? 'DJ' : store.category === 'bar' ? L(BARTENDER) : store.workshop === 'info' ? '🎮 ' + L(INFO_TEXT.gameGuide) : store.category === 'memorial' ? 'ℹ️ ' + L(roomKit().MEMORIAL_TEXT.guide) : store.workshop === 'pool' ? '🛟 ' + L(roomKit().POOL_TEXT.lifeguard) : store.workshop === 'bank' ? bankGame.tellerLabel() : store.workshop === 'invest' ? invest.clerkLabel() : store.workshop === 'dance' ? '💃 ' + t('dance.teacher') : store.workshop === 'escape' ? '🗝️ ' + (store.clerkName ? L(store.clerkName) : t('escape.owner')) : CRAFT[store.craft] ? '🛠️ ' + L(BK_TEXT.master) : store.clerkName ? L(store.clerkName) : t('npc.clerk'), store.category === 'memorial' ? roomKit().GUIDE_LOOK : store.workshop === 'pool' ? roomKit().LIFEGUARD_LOOK : store.workshop === 'themepark' ? { ...randomLook(), ...PARK_UNIFORM } : store.clerkLook);
    built.clerkNpc.ch.root.position.set(built.clerk.x, built.clerk.y || 0, built.clerk.z);
    // A roaming clerk starts on the shop floor, in front of the counter (all
    // the displays are on that side, so the walk never cuts through it).
    if (store.clerkRoams) built.clerkNpc.ch.root.position.set(built.clerk.x - 1.9, 0, built.clerk.z - 1.75);
    built.clerkNpc.ch.root.rotation.y = built.clerk.ry;
    built.scene.add(built.clerkNpc.ch.root);
  }
  clerk = built.clerkNpc || null;
  if (built.investBoard) invest.showBoard(built.investBoard, built.investChart, built.investNews); // 모두증권's price board (game/invest.js)
  roam.to = null; roam.wait = 2; roam.hiAt = performance.now(); // (the door greeting is enough at first)
  if (built.trainer && !built.trainerNpc) {
    built.trainerNpc = makeNpc($('labels'), L(TRAINER_NAME), TRAINER_LOOK);
    built.trainerNpc.ch.root.position.set(built.trainer.x, 0, built.trainer.z);
    built.trainerNpc.ch.root.rotation.y = built.trainer.ry;
    built.scene.add(built.trainerNpc.ch.root);
  }
  trainer = built.trainerNpc || null;
  if (built.stations?.instructor && !built.studioNpcs) {
    const hidden = () => { const o = makeNpc($('labels'), ''); o.tag.style.visibility = 'hidden'; return o; };
    const put = (o, x, z, ry) => { o.ch.root.position.set(x, 0, z); o.ch.root.rotation.y = ry; built.scene.add(o.ch.root); return o; };
    const ins = built.stations.instructor;
    const lead = put(makeNpc($('labels'), '🧘 ' + L(INSTRUCTOR_NAME)), ins.x, ins.z, ins.ry);
    const members = built.stations.studio.filter((s) => s.npc && s.kind === 'yoga').map((s) => put(hidden(), s.x, s.z, s.face));
    const riders = built.stations.studio.filter((s) => s.npc && s.kind === 'reformer').map((s) => {
      const o = put(hidden(), s.lie.x, s.lie.z, s.lie.ry);
      o.ch.activity('reformer');
      return o;
    });
    built.studioNpcs = { lead, class: [lead, ...members], all: [lead, ...members, ...riders] };
  }
  interior.studioNpcs = built.studioNpcs || null;
  instructor = built.studioNpcs?.lead || null;
  studioPose = '';
  if (built.barkeep && !built.barkeepNpc) {
    built.barkeepNpc = makeNpc($('labels'), L(BARTENDER));
    built.barkeepNpc.ch.root.position.set(built.barkeep.x, built.barkeep.y || 0, built.barkeep.z); // (y: a step behind a bar, core/counter-face.js)
    built.barkeepNpc.ch.root.rotation.y = built.barkeep.ry;
    built.scene.add(built.barkeepNpc.ch.root);
  }
  barkeep = built.barkeepNpc || null;
  // Information Centers: the area guide next to the game guide (the clerk).
  if (built.stations?.areaGuide && !built.areaGuideNpc) { // (parks, stations and trains have no stations)
    const g = built.stations.areaGuide;
    built.areaGuideNpc = makeNpc($('labels'), '🗺️ ' + L(INFO_TEXT.areaGuide));
    built.areaGuideNpc.ch.root.position.set(g.x, 0, g.z);
    built.areaGuideNpc.ch.root.rotation.y = g.ry;
    built.scene.add(built.areaGuideNpc.ch.root);
  }
  areaGuide = built.areaGuideNpc || null;
  // A tarot café with two tables has a second reader.
  if (built.stations?.tarotReaders?.length > 1 && !built.readerNpcs) {
    built.readerNpcs = built.stations.tarotReaders.slice(1).map((r) => {
      const o = makeNpc($('labels'), '🔮 ' + L(tarotGame().TAROT_TEXT.reader));
      o.ch.root.position.set(r.x, 0, r.z);
      o.ch.root.rotation.y = r.ry;
      built.scene.add(o.ch.root);
      return o;
    });
  }
  interior.readerNpcs = built.readerNpcs || null;
  // The Han River park's market: a seller behind each stall.
  if (built.vendors?.length && !built.vendorNpcs) {
    built.vendorNpcs = built.vendors.map((v) => {
      const o = makeNpc($('labels'), '', built.themepark ? { ...randomLook(), ...PARK_UNIFORM } : undefined); // (Modu Land's food truck sellers wear the park's uniform)
      o.tag.style.visibility = 'hidden'; // (the stall's sign says who they are; speech bubbles still show)
      o.ch.root.position.set(v.x, v.y || 0, v.z);
      if (v.sit) { o.ch.activity('sit'); o.labelY = 1.5 + (v.y || 0); } // (the food truck sellers sit up at their hatch)
      o.ch.root.rotation.y = v.ry;
      built.scene.add(o.ch.root);
      return o;
    });
  }
  interior.vendorNpcs = built.vendorNpcs || null;
  // The Curve Runway's audience: people already sitting in some of the seats.
  if (built.stations?.runway?.[0]?.audience && !built.audienceNpcs) {
    built.scene.updateMatrixWorld();
    built.audienceNpcs = built.stations.runway[0].audience.map((s) => {
      const o = makeNpc($('labels'), '');
      o.tag.style.visibility = 'hidden';
      const f = seatFit(built.scene, s);
      o.ch.root.position.set(f?.x ?? s.x, f?.y ?? 0, f?.z ?? s.z);
      o.ch.root.rotation.y = s.ry;
      o.ch.activity('sit'); // the sitting clip, legs along the seat
      built.scene.add(o.ch.root);
      return o;
    });
  }
  interior.audienceNpcs = built.audienceNpcs || null;
  // DDP Hall: visitors already standing round, looking at the design pieces.
  if (built.stations?.visitors && !built.visitorNpcs) {
    built.visitorNpcs = built.stations.visitors.map((s) => {
      const o = makeNpc($('labels'), '', s.look && { ...randomLook(), ...s.look });
      o.tag.style.visibility = 'hidden';
      o.ch.root.position.set(s.x, 0, s.z);
      o.ch.root.rotation.y = s.ry;
      if (s.act) o.ch.activity(s.act); // (the dance academy's class, dancing)
      built.scene.add(o.ch.root);
      return o;
    });
  }
  interior.visitorNpcs = built.visitorNpcs || null;
  // Bars: regulars already sitting at the counter or a table, or standing
  // round the sports pub's high tables (core/bar-styles.js).
  if (built.stations?.patrons && !built.patronNpcs) {
    built.scene.updateMatrixWorld();
    built.patronNpcs = built.stations.patrons.map((s) => {
      const o = makeNpc($('labels'), '', s.glow ? { ...randomLook(), glow: Date.now() + 3 * 864e5 } : s.look && { ...randomLook(), ...s.look }); // (glow: the skin clinic's customer, core/glow.js)
      o.tag.style.visibility = 'hidden'; // (speech bubbles still show)
      const f = s.sit ? seatFit(built.scene, s) : null;
      o.ch.root.position.set(f?.x ?? s.x, f?.y ?? (s.y || 0), f?.z ?? s.z); // (y: up in the stands at Modu Ballpark)
      o.ch.root.rotation.y = s.ry;
      if (s.sit) o.ch.activity('sit');
      else if (s.act) o.ch.activity(s.act); // (the climbing gym's climbers, hanging on the wall)
      built.scene.add(o.ch.root);
      return o;
    });
    // Modu Ballpark's cheer squads, on their stages: the cheer leader
    // (with a name tag, for the chants) and the cheer dancers.
    for (const s of built.stations.cheerSquad || []) {
      const o = makeNpc($('labels'), s.role === 'leader' ? '📣 ' + L(DOME_TEXT.leader) : '');
      if (s.role !== 'leader') o.tag.style.visibility = 'hidden';
      o.ch.root.position.set(s.x, s.y, s.z);
      o.ch.root.rotation.y = s.ry;
      o.squad = s;
      built.scene.add(o.ch.root);
      built.patronNpcs.push(o);
    }
  }
  interior.patronNpcs = built.patronNpcs || null;
  // Myeongdong Cathedral: the priest and the altar servers saying Mass
  // (core/cathedral-mass.js, with the room).
  if (built.stations?.mass && !built.massNpcs) built.massNpcs = new (roomKit().CathedralMass)(built, $('labels'), L);
  interior.massNpcs = built.massNpcs || null;
  // The Arts Center's Opera Theater: the orchestra, conductor and dancers (core/stage-show.js, with the room).
  if (built.stations?.stage && !built.stageShow) built.stageShow = new (roomKit().StageShow)(built, $('labels'), L, { music, toast: (s) => shop.toast(s) });
  interior.stageShow = built.stageShow || null;
  // Its confession room: the priest behind the lattice (core/confession-room.js).
  if (built.stations?.confession && !built.confession) built.confession = new (roomKit().ConfessionPriest)(built, $('labels'), L, (s) => seatFit(built.scene, s));
  interior.confession = built.confession || null;
  // Each ride's attendant by its gate, named after the ride (the coaster's too).
  if (built.stations?.rideStaff && !built.rideStaff) {
    built.rideStaff = {};
    for (const st of built.stations.rideStaff) {
      const o = makeNpc($('labels'), RIDE_EMOJI[st.kind] + ' ' + t('ride.staff', { name: L(RIDE_NAME[st.kind]) }), { ...randomLook(), ...PARK_UNIFORM });
      o.ch.root.position.set(st.x, 0, st.z);
      o.ch.root.rotation.y = st.ry;
      built.scene.add(o.ch.root);
      built.rideStaff[st.kind] = o;
    }
  }
  interior.rideStaff = built.rideStaff || null;
  parkTickets.spawn(built); // (the island's ticket guide)
  interior.riderNpcs = parkRiders.spawn(built) || null;
  if (!balloonClown.spawn(built)) balloonClown.leave();
  if (built.stations?.coasterStaff && !built.coasterStaff) {
    built.coasterStaff = built.stations.coasterStaff.map((st) => {
      const o = makeNpc($('labels'), '🎢 ' + t('ride.staff', { name: L(COASTER_NAME) }), { ...randomLook(), ...PARK_UNIFORM });
      o.ch.root.position.set(st.x, 0, st.z);
      o.ch.root.rotation.y = st.ry;
      built.scene.add(o.ch.root);
      return o;
    });
  }
  interior.coasterStaff = built.coasterStaff || null;
  if (built.dome) wireDome(built, store);
  // The sports pub: when someone scores on the big screen, the whole pub
  // jumps up and cheers, and someone shouts "골!".
  if (built.stations?.match) {
    built.stations.match.onGoal = () => {
      if (interior?.store !== store) return;
      const crowd = interior.patronNpcs || [];
      crowd.forEach((o, i) => setTimeout(() => o.ch.play(i % 3 === 2 ? 'clap' : 'cheer'), i * 90));
      const fans = crowd.filter((_, i) => !built.stations.patrons[i]?.sit); // (the ones watching the screen)
      if (fans.length) say(fans[Math.floor(Math.random() * fans.length)], $('labels'), GOAL_SHOUT);
    };
  }
  // The record café: someone is already at the far end of the listening bar,
  // headphones on, nodding along.
  const bar = built.stations?.listening;
  if (bar?.length > 1 && !built.listenerNpcs) {
    const s = bar[0];
    const o = makeNpc($('labels'), '');
    o.tag.style.visibility = 'hidden';
    o.ch.root.position.set(s.x, 0, s.z);
    o.ch.root.rotation.y = s.ry;
    o.ch.activity('listen');
    built.scene.add(o.ch.root);
    s.taken = true; s.npc = true;
    if (s.rack) s.rack.visible = false;
    built.listenerNpcs = [o];
  }
  interior.listenerNpcs = built.listenerNpcs || null;
  if (store.birds && !built.pets) { // the parrot shop: its birds sit on perches (game/bird-shop.js)
    if (!built.birds) built.birds = import('./game/bird-shop.js').then((m) => { built.pets = m.birdShopPets(built, adoptables(store)); if (interior?.store === store) { interior.pets = built.pets; interior.collision = activeCollision = built.collision; } }).catch(() => { built.birds = null; });
  } else if (store.usedFurniture) { // the used furniture shop: what players sold, on the floor (game/used-furniture-room.js), each time
    import('./game/used-furniture-room.js').then((m) => m.dressShop(built, { wallet, items: ITEMS, stores: storeData, done: () => { if (interior?.store === store) interior.collision = activeCollision = built.collision; } })).catch(() => {});
  } else if (store.pets && !built.pets) built.pets = new Pets(built.scene, built.room, (x, z, r) => built.collision.blocked(x, z, r), store.pets, 6, adoptables(store));
  interior.pets = built.pets || null;
  if (built.club) roomKit().xmasClub(built, store); // Christmas in the clubs (game/xmas-clubs.js)
  missionEvent('visit', store.id);
  deliveryArrived(store.id);
  if (store.music) enterMusicCafe();
  if (store.kpop) enterKpopCafe();
  if (store.cinema) enterKpopCafe('cinema', store.cinema);
  if (store.category === 'bar') enterMusicCafe('jazz'); // a quiet bar plays jazz
  if (built.massNpcs) { enterMusicCafe('organ'); shop.toast(L(roomKit().CATHEDRAL_TEXT.welcome)); } // the cathedral: its organ, softly
  if (built.stageShow) { enterMusicCafe('concert'); built.stageShow.enter(); document.body.classList.add('in-show'); } // the Opera Theater: only the orchestra plays
  if (store.genre) enterClub(store.genre);
  if (built.gocheok) gocheok.enter(built);
  if (store.music || store.kpop || store.category === 'bar' || built.massNpcs || built.stageShow || built.gocheok || store.genre) musicOffNote(store.id, () => interior?.store === store);
  if (store.workshop === 'dance') danceAcademy.enter();
  if (['tojeong', 'starmatch', 'saju'].includes(store.workshop)) fortune.enter();
  if (store.workshop === 'escape') escapeRoom.enter();
  if (store.workshop === 'golf') screenGolf.ready();
  if (store.workshop === 'livecafe') liveStage.enter();
  const quiet = store.category === 'library';
  const museum = store.category === 'museum';
  const hello = store.category === 'school' ? PHRASES.school[0] : quiet ? PHRASES.library[0] : museum ? PHRASES.museum[0] : store.category === 'memorial' ? PHRASES.memorial[0] : store.workshop === 'photo-show' ? PHRASES.photoshow[0] : store.category === 'culture' ? PHRASES.culture[0] : PHRASES.welcome[0];
  if (clerk && !walkIn) setTimeout(() => clerk && say(clerk, $('labels'), hello), 600);
  if (store.open) {
    // An open-air park is part of the street: the same people around you
    // (our spot sent in the street's metres), the street's people walking
    // by. Only from somewhere else (a taxi from a shop) join the street.
    if (!onStreetRoom()) { const [wx, wz] = myWorldSpot(); joinRoom(roomId, scene, { x: wx, z: wz }); }
    return;
  }
  npcs.setVisible(false);
  if (store.category === 'home') {
    goSolo(built.scene); // alone until game/home-visits.js opens the home to visitors
    if (!store.visitHost) openHome(store, built);
    homeVisits().then((hv) => { if (interior?.store === store) hv.entered(store, built); }, (e) => console.warn('visits', e));
  } else if (store.solo) goSolo(built.scene); // (the cathedral's confession room: you alone)
  else joinRoom(`${roomId}-${store.netRoom || store.id}`, built.scene); // (netRoom: one train's car, game/subway.js)
}

// The War History Museum's altar: a white chrysanthemum on it and a bow (others
// see the bow; the flowers are only in your own view of the room).
function layMemorialFlower() {
  interior?.stations?.layFlower?.();
  me.play('bow');
  net.sendEmote('bow');
  shop.toast(L(roomKit().MEMORIAL_TEXT.laid));
}

// The War History Museum's floors, for the lift's floor list.
const memorialFloors = () => roomKit().MEMORIAL_FLOORS.map(({ floor, halls }) => ({
  floor, lines: [...(floor === 2 ? [L(roomKit().DONATED.title)] : []), ...halls.map((k) => L(roomKit().MEMORIAL_HALLS[k].name))],
}));

// The museums' lifts (the art museum, the War History Museum, Seoul Forest's photo show): each floor
// is its own interior; you step out by the lift.
function goMuseumFloor(floor) {
  if (mode !== 'store' || !(['museum', 'memorial'].includes(interior?.store.category) || interior?.store.workshop === 'photo-show') || roomKit().floorOf(interior.store) === floor) return;
  const front = interior.front;
  standUp();
  if (museumUi.open) museumUi.close();
  if (clerk) { clerk.tag.style.display = 'none'; clerk.bubble?.remove(); clerk.bubble = null; } // the docent stays downstairs
  enterStore({ ...front, store: roomKit().museumFloorStore(front.store, floor) });
  const l = interior.stations.lift;
  moveMeTo(interior.scene, l.x, l.z + 0.6, Math.PI); // facing the lift, so the camera is out in the hall
  const fade = $('fade');
  if (fade) { fade.classList.remove('go'); void fade.offsetWidth; fade.classList.add('go'); }
}

// Modu Land's haunted house (core/haunted.js): its own interior, entered
// from the park. As with the museum's floors, the way out to the street
// (taxi, map, teleport) is still the park's gate; only its exit door leads
// back into the park, in front of the house.
let hauntSwitching = 0; // (one scene change per tap, however fast you tap)
const hauntFade = () => { const fade = $('fade'); if (fade) { fade.classList.remove('go'); void fade.offsetWidth; fade.classList.add('go'); } };
function enterHaunted(inner = roomKit().HAUNT_STORE) { // (also the zoo's Sea Animals hall: SEA_STORE, from the zoo)
  const sea = inner === SEA_STORE;
  if (mode !== 'store' || !(sea ? interior?.zooPark : interior?.themepark) || performance.now() < hauntSwitching) return;
  hauntSwitching = performance.now() + 700;
  const front = interior.front;
  endRide();
  standUp();
  if (galleryUi.open) galleryUi.close();
  if (clerk) { clerk.tag.style.display = 'none'; clerk.bubble?.remove(); clerk.bubble = null; } // the ticket clerk stays outside
  if (sea) setRiding(false);
  if (sea) zooVisit.hideLabels();
  enterStore({ ...front, store: inner, parkFront: front });
  if (sea) { hauntFade(); return; }
  const built = interiorCache.get(roomKit().HAUNT_STORE.id);
  built.resetVisit();
  built.onScare = (kind) => (kind === 'ghost' ? sfx.ghostly() : sfx.tock(0.25, 260));
  built.setSignLang(signsTranslated ? getLanguage() : null);
  hauntFade();
  shop.toast(L(HAUNT_TEXT.hello));
}
// The priest's name tag and words go with the room (nothing is kept).
function hideConfession() {
  for (const o of interior?.confession?.all || []) { o.tag.style.display = 'none'; o.bubble?.remove(); o.bubble = null; }
}
function backToPark() {
  const park = interior?.front?.parkFront;
  if (mode !== 'store' || !park || performance.now() < hauntSwitching) return;
  hauntSwitching = performance.now() + 700;
  if (hauntUi.open) hauntUi.close();
  if (runwayUi.open) runwayUi.close();
  standUp();
  const fromRunway = interior.store.workshop === 'runway';
  if (fromRunway) { leaveRunwayLine(); runwayLine.clear(); }
  const fromConfession = !!interior.confession, fromStore = interior.store.id;
  const fromDoor = interior.store.arcticDoor; // (out of the Igloo Café: in front of its tunnel)
  if (fromDoor && clerk) { clerk.tag.style.display = 'none'; clerk.bubble?.remove(); clerk.bubble = null; } // (its elf stays in there)
  const fromArctic = interior.store.workshop === 'arctic' || !!interior.airCabin; // (back from the North Pole, or off the plane: at gate N1)
  if (escapeRoom.loaded && interior.store.workshop === 'escape') escapeRoom.leave();
  if (fromConfession) { interior.confession.reset(); hideConfession(); }
  enterStore(park);
  if (fromConfession) {
    // Back in the nave, in front of the confessional, facing away from it.
    const d = interior.stations.confessional[0];
    moveMeTo(interior.scene, d.x, d.z, -Math.PI / 2);
  } else if (fromDoor && interior.arctic) {
    const d = interior.arctic[fromDoor + 'Door'];
    moveMeTo(interior.scene, d.x, d.z, d.ry);
  } else if (fromArctic && interior.airDesk) {
    const g = interior.airDesk.gate;
    moveMeTo(interior.scene, g.x - 0.8, g.z, Math.PI / 2);
  } else if (fromRunway) {
    // Back in DDP Hall, in front of the runway's door, facing into the hall.
    const d = interior.stations.runwayDoor[0];
    moveMeTo(interior.scene, d.x, d.z + 0.6, 0);
  } else if (interior.forest) {
    const g = interior.forest.galleries.find((q) => fromStore.startsWith(q.id)); // (out of a gallery: in front of it)
    if (g) moveMeTo(interior.scene, g.dx, g.dz, g.ry);
  } else if (interior.zooPark) {
    // Out of the Sea Animals hall's door onto the zoo's path, facing away from it.
    const d = interior.stations.seaDoor[0];
    moveMeTo(interior.scene, d.x, d.z, d.ry);
  } else if (interior.subway) {
    // Out of the escape room: beside the station's route map.
    const d = interior.subway.routeMap;
    moveMeTo(interior.scene, d.x + 1.3, d.z + 0.6, -Math.PI / 2); // (facing the map: the camera stays clear of the pillar)
  } else {
    moveMeTo(interior.scene, roomKit().HAUNT_SPOT.x, roomKit().HAUNT_SPOT.z, roomKit().HAUNT_SPOT.ry); // out in front of the door
  }
  hauntFade();
}

// Myeongdong Cathedral's confessional: the confession room behind its
// curtain (core/confession-room.js) is its own room and you are alone in
// it. The game leaves multiplayer while you are inside (enterStore:
// store.solo), and what you type there goes only to the priest, on this
// device (game/chat.js: game.confession). Its door leads back into the nave.
function enterConfession() {
  if (mode !== 'store' || interior?.store.workshop !== 'cathedral' || performance.now() < hauntSwitching) return;
  hauntSwitching = performance.now() + 700;
  const front = interior.front;
  standUp();
  for (const o of [...(interior.massNpcs?.all || []), ...(interior.patronNpcs || [])]) { o.tag.style.display = 'none'; o.bubble?.remove(); o.bubble = null; }
  leaveMusicCafe(); // (the organ stays in the nave; it plays again when you come back)
  enterStore({ ...front, store: roomKit().CONFESSION_STORE, parkFront: front });
  interior.confession?.reset();
  interior.confession?.greet();
  hauntFade();
  shop.toast(L(roomKit().CONFESSION_TEXT.private), 7000);
}

// DDP Hall's back door: the Curve Runway is its own room behind it (as with
// the haunted house, the way out to the street is still the hall's front door;
// the runway's door leads back into the hall).
function enterRunwayRoom() {
  if (mode !== 'store' || interior?.store.workshop !== 'ddp-hall' || performance.now() < hauntSwitching) return;
  hauntSwitching = performance.now() + 700;
  const front = interior.front;
  standUp();
  for (const o of interior.visitorNpcs || []) { o.bubble?.remove(); o.bubble = null; }
  runwayLine.clear(); // (whoever is in line will say so)
  enterStore({ ...front, store: RUNWAY_STORE, parkFront: front });
  hauntFade();
  setTimeout(() => { if (interior?.store.workshop === 'runway' && !runwayUi.open) shop.toast(L(roomKit().RUNWAY_TEXT.startHint), 5000); }, 800); // (after the fade)
}

const BARTENDER = { en: 'Bartender', ko: '바텐더', ja: 'バーテンダー', zh: '调酒师' };
const GOAL_SHOUT = ['골!!!', 'gol', 'GOAL!!!']; // the sports pub's crowd
// Modu Ballpark (core/dome.js): the crowd and the cheer squads react to
// the game, the cheer leader leads a chant now and then.
function wireDome(built, store) {
  const dome = built.dome;
  if (performance.now() - (built.welcomedAt || -1e9) > 90e3) { built.welcomedAt = performance.now(); shop.toast(L(DOME_TEXT.welcome)); }
  if (dome.ev.onCheer) return;
  const here = () => interior?.store === store;
  const squadOf = (side) => (built.patronNpcs || []).filter((o) => o.squad?.side === side);
  const fans = () => (built.patronNpcs || []).filter((o) => !o.squad);
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  dome.ev.onCheer = (res, team) => {
    if (!here()) return;
    if (res === 'crack') { sfx.tock(1, 1500); return; }
    const side = dome.sideOf(team.id), other = side === 'home' ? 'away' : 'home';
    if (['1B', '2B', '3B', 'HR'].includes(res)) {
      dome.jump(side, res === 'HR' ? 1.4 : 0.9);
      ballparkCams.teamHit(team.id); // (cheer towels up: game/ballpark-towel.js)
      if (res === 'HR') dome.jump('all', 0.6);
      sfx.crowd(res === 'HR' ? 1 : 0.55);
      squadOf(side).forEach((o, i) => setTimeout(() => o.ch.play('cheer'), i * 120));
      const crowd = fans();
      crowd.forEach((o, i) => { if (i % 2 === 0) setTimeout(() => o.ch.play(i % 4 ? 'clap' : 'cheer'), i * 80); });
      if (crowd.length) say(pickOne(crowd), $('labels'), pickOne(res === 'HR' ? DOME_SHOUT.HR : DOME_SHOUT.hit));
    } else if (res === 'K') {
      dome.jump(other, 0.6);
      sfx.crowd(0.25);
      const leader = squadOf(other).find((o) => o.squad.role === 'leader');
      if (leader) say(leader, $('labels'), pickOne(DOME_SHOUT.K));
    }
  };
  dome.ev.onChant = (side, team) => {
    if (!here()) return;
    const squad = squadOf(side);
    const leader = squad.find((o) => o.squad.role === 'leader');
    if (leader) say(leader, $('labels'), chantPhrase(team));
    squad.forEach((o, i) => setTimeout(() => o.ch.play(i ? 'clap' : 'cheer'), 800 + i * 100));
    dome.jump(side, 0.45);
    sfx.chant();
  };
}
// walkOut: stepping off an open-air park onto the street (openParks): you
// come out where you are, no bell.
function leaveStore(walkOut = false) {
  if (mode !== 'store') return;
  const openPark = interior.store?.open ? openParks.find((o) => o.item.store === interior.store) : null;
  // Trying something on only lasts while you are in the shop: walking out
  // without buying puts your own look back.
  if (!$('revert-look').hidden) { setLook(myLook); $('revert-look').hidden = true; }
  if (poolGame.pool.mode?.kind === 'race') poolGame.endRace(); // (friends hear we left)
  if (poolGame.wearingSwim()) setLook(myLook); // out of the pool hall: own clothes back before the street sees you
  if (subway.metro) endMetro(); // (a taxi or teleport from the train)
  if (interior.store?.workshop === 'runway') { leaveRunwayLine(); runwayLine.clear(); }
  endRide();
  setRiding(false); // (the zoo's carts stay in the zoo)
  zooVisit.hideLabels();
  namsanCable.stop();
  boatTaxi.stop();
  standUp();
  clearMeal();
  closeHome();
  homeVisitsLoaded?.left();
  boardGames.leftRoom();
  closeHatWorkshop(false);
  interior.confession?.reset();
  interior.onLeave?.(); // (a room's own goodbye, e.g. Modu Sky's lift down)
  hideConfession();
  if (orderUi.open) orderUi.close();
  grillTable.leftRoom();
  if (fishingUi.open) fishingUi.close();
  if (marketUi.open) marketUi.close();
  if (resaleUi.open) resaleUi.close();
  usedFurnUi.close();
  potatoMarket.close();
  if (ramenUi.open) ramenUi.close();
  if (kimchiUi.open) kimchiUi.close();
  if (japchaeUi.open) japchaeUi.close();
  if (kimbapUi.open) kimbapUi.close();
  if (tteokUi.open) tteokUi.close();
  if (bibimbapUi.open) bibimbapUi.close();
  if (kimchiSellUi.open) kimchiSellUi.close();
  tarot.tarotUi.close();
  tarot.leaveTarotLine(true);
  gymSpot = null; // (you leave by the door, not off the bench)
  for (const g of [pochaUi, jobUi, karaokeUi, noraebang, runwayUi, photoUi, clawUi, dalgonaCart.ui, battingUi, bowlingUi, climbUi, aimUi, fightUi, galleryUi, hauntUi, dartsUi, duckUi, emblemUi, infoUi, saunaUi, gymUi, bookUi, academyUi, boardUi, museumUi, loveLockUi, wishUi, templeLanterns.ui, fishBait.ui, dishUpgrade.ui, farm.ui, seedShop.ui, weeklyTitles.ui, cameraKit.ui]) if (g.open) g.close();
  beautyUi.close();
  listenBar.stop(); // (puts the café's music back first)
  liveStage.leave(); // (tells the room the song is over, while still in it)
  interior.stageShow?.leave();
  leaveMusicCafe();
  leaveKpopCafe();
  leaveClub();
  gocheok.leave();
  if (danceAcademy.loaded) danceAcademy.leave();
  fortune.close();
  if (escapeRoom.loaded) escapeRoom.leave();
  if (screenGolf.loaded) screenGolf.leave();
  // Every name tag and bubble this room put on screen goes with it (Another
  // Land's ride attendants and guests, the bar regulars, the yoga class),
  // or they'd hang over the street where they last stood.
  for (const o of [clerk, trainer, barkeep, areaGuide, instructor, ...(interior.readerNpcs || []), ...(interior.vendorNpcs || []), ...(interior.patronNpcs || []), ...Object.values(interior.rideStaff || {}), ...(interior.riderNpcs || []), ...(interior.coasterStaff || []), ...(interior.studioNpcs?.all || []), ...(interior.massNpcs?.all || []), ...(interior.stageShow?.all || [])]) if (o) { o.tag.style.display = 'none'; o.bubble?.remove(); o.bubble = null; }
  balloonClown.hideLabels();
  parkTickets.hideLabels();
  clerk = null;
  trainer = null;
  instructor = null;
  barkeep = null;
  areaGuide = null;
  if (counterUi.open) counterUi.close();
  npcs.setVisible(true);
  if (interior.store?.category !== 'station' && interior.store?.category !== 'train' && !openPark) sfx.doorbell();
  const it = interior.front;
  const here = { x: me.root.position.x, z: me.root.position.z, ry: me.root.rotation.y };
  mode = 'street';
  activeScene = scene;
  activeCollision = collision;
  if (openPark) {
    // Out of an open-air park (walking off its lawn, or its Exit button):
    // where you stand, on the nearest free spot (the pier is over the water).
    const [wx, wz] = parkWorld(openPark, here.x, here.z);
    const [ex, ez] = findFreeSpot(wx, wz);
    moveMeTo(scene, ex, ez, here.ry + openPark.ry, cam.yaw + openPark.ry, walkOut ? openPark.toWorld : null);
  } else {
    // Face the street, the camera as it was when we went in (the street looks
    // the way it did). Step out a little in front of the door, on a spot that is not inside a
    // building (some shop fronts sit close to their neighbours).
    const ry = it.group.rotation.y;
    const [ex, ez] = findFreeSpot(it.door.x + Math.sin(ry) * 1.2, it.door.z + Math.cos(ry) * 1.2);
    moveMeTo(scene, ex, ez, ry, doorCam?.yaw);
    if (doorCam) { cam.pitch = doorCam.pitch; cam.dist = doorCam.dist; }
  }
  doorCam = null;
  document.body.classList.remove('in-store', 'in-show');
  shop.leaveStore();
  interior = null;
  if (guide?.room) clearGuide(); else if (guide) $('guide').hidden = false;
  if (!openPark || !onStreetRoom()) joinRoom(roomId, scene, { x: me.root.position.x, z: me.root.position.z }); // (out of an open park: already there)
}

// ---------- Subway station ----------
// Down by a stream (core/stream.js): which layer you are on and how high.
let byStream = null; // { i, y, low, stair } while on a stream's stairs or banks
const noBikeStairs = createNoBikeStairs({ toast: (m) => shop.toast(m), text: () => t('stairs.noBike') }); // (game/no-bike-stairs.js)
function updateStream(p, px0, pz0) {
  if (!streams.length) return 0;
  let s = streamAt(streams, p.x, p.z, !!byStream?.low);
  if (s?.stair && riding) { p.x = px0; p.z = pz0; s = streamAt(streams, p.x, p.z, !!byStream?.low); noBikeStairs(); } // no bikes down the steps (and say so)
  byStream = s && (s.low || s.stair) ? s : null;
  if (mode === 'street') activeCollision = byStream?.low ? streamCollision : collision;
  return s ? s.y : 0;
}

// Station halls, ticket gates and riding the train (src/game/subway.js).
const subway = createSubway(subwayStations, {
  get interior() { return interior; }, get scene() { return scene; }, get cam() { return cam; },
  get me() { return me; }, get mode() { return mode; }, get riding() { return riding; }, get seated() { return seated; },
  get wallet() { return wallet; }, get shop() { return shop; }, get sfx() { return sfx; }, get others() { return others; },
  enterStore, leaveStore, moveMeTo, findFreeSpot, goSolo, clearAction: () => { action = STALE; },
  onArrive: (k) => subwayArrived(k),
  ghostStopOk: () => onlineOp || !!testRoom, // (the stop in no timetable: operators only for now, as the route map's button)
  onGhostStop: (front) => import('./game/last-train-entry.js').then((m) => { enterStore({ ...front, store: m.TRAIN_STORE, parkFront: front }); hauntFade(); }, () => enterStore(front)),
  onNoBikeStairs: noBikeStairs,
  streetY: (p, px0, pz0) => { const y = updateStream(p, px0, pz0); const h = FEET + (y || skateY || basketball.basketY || hillY(map.landmarks, p.x, p.z) || yardY(map.landmarks, p.x, p.z) || terraceY(map.landmarks, p.x, p.z) || buskingGroundY(map.landmarks, p.x, p.z) || bukchonY(p.x, p.z) || slopeY(p.x, p.z) || namsanWalk.y(p.x, p.z) || naksanY(p.x, p.z) || northY(p.x, p.z) || nanji.y(p.x, p.z) || oksu.y(p.x, p.z) || hyeonchungwon.y(p.x, p.z) || bukhan.y(p.x, p.z) || gimpo.y(p.x, p.z) || hanBridges.y(p.x, p.z) || hanParkGround.y(p.x, p.z)); return y || skateY || basketball.basketY ? h : drawnFloor.y(p.x, p.z, h); }, // down by a stream, in the skate park, up a park hill, Myeongdong Cathedral's hill, Bongeunsa's Buddha terrace, the busking bank, Bukchon's hill, Gyeongnidan-gil, the Namsan trail, Naksan, Bugaksan/Inwangsan, Haneul Park, Dalmaji Park, the National Cemetery or a Han bridge
});
const { stationStores, GATE_TEXT, METRO_TEXT, stationIndex, boardTrain, pickStop, metroGetOff, endMetro, passGate, gateFree, updateSubway } = subway;

// Translate signs (storefronts and zone boards) into the chosen language.
const supportPlaces = []; // [district, 'spot' | 'wall', where] (debug)
const hiringRedraws = []; // hiring posters (set up below), redrawn in the sign language
const hiringPlaces = []; // [shop id, 'spot' | 'wall', spot id or [x, z]] (for checks)
const applySigns = () => {
  storefronts.setTranslated(signsTranslated, getLanguage());
  zones.setTranslated(signsTranslated, getLanguage());
  for (const e of subwayEntrances) e.setTranslated(signsTranslated, getLanguage());
  setParkSignsLang(signsTranslated ? getLanguage() : null); // park information boards
  for (const f of hiringRedraws) f(signsTranslated ? getLanguage() : 'en');
  for (const b of interiorCache.values()) b.setSignLang?.(signsTranslated ? getLanguage() : null); // the haunted house
  $('signs-btn').setAttribute('aria-pressed', String(signsTranslated));
  $('signs-btn').title = t(signsTranslated ? 'hud.signsOn' : 'hud.signsOff');
};
$('signs-btn').onclick = () => {
  signsTranslated = !signsTranslated;
  applySigns();
};
onLanguageChange(() => { if (signsTranslated) applySigns(); });

// Sound effects (on by default; remembered on this device).
const sfx = new Sfx();
const soundFiles = new SoundFiles(sfx, BASE); // shop blips (Kenney, CC0)
const motionSound = new MotionSound(sfx, soundFiles); // footsteps, wind, engine, bell and horn
// Bicycle bell / horn while riding: you and nearby players hear it.
let shownHonk = null, honkAt = 0;
function honk() {
  if (!shownHonk || performance.now() - honkAt < 900) return;
  honkAt = performance.now();
  motionSound.honk(shownHonk);
  net.sendEmote(honkMsg(shownHonk));
}
$('honk-btn').addEventListener('pointerdown', (e) => { e.preventDefault(); honk(); });
addEventListener('keydown', (e) => { if (e.code === 'KeyH' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) honk(); });
try { sfx.on = localStorage.getItem('mk.sfx') !== '0'; } catch { /* ignore */ }
$('sfx-btn').setAttribute('aria-pressed', String(sfx.on));
$('sfx-btn').onclick = () => {
  sfx.on = !sfx.on;
  $('sfx-btn').setAttribute('aria-pressed', String(sfx.on));
  try { localStorage.setItem('mk.sfx', sfx.on ? '1' : '0'); } catch { /* ignore */ }
  if (sfx.on) sfx.doorbell(); // preview
  else motionSound.stopAll();
};
createFrameRateSetting({ row: $('fps-btn'), saverRow: $('saver-btn'), gfx, phone: onPhone, t, onLanguageChange });
$('steady-btn').setAttribute('aria-pressed', String(steadyWalk));
$('steady-btn').onclick = () => {
  steadyWalk = !steadyWalk;
  $('steady-btn').setAttribute('aria-pressed', String(steadyWalk));
  try { localStorage.setItem(STEADY_KEY, steadyWalk ? '1' : '0'); } catch { /* ignore */ }
};
// Gentle ride effects (the roller coaster): half the zoom and shake, no leaning.
const RIDE_FX_KEY = 'mk.rideFx'; // 'soft': the gentle ride effects (Settings)
let rideFxSoft = false;
try { rideFxSoft = localStorage.getItem(RIDE_FX_KEY) === 'soft'; } catch { /* ignore */ }
$('ridefx-btn').setAttribute('aria-pressed', String(rideFxSoft));
$('ridefx-btn').onclick = () => {
  rideFxSoft = !rideFxSoft;
  $('ridefx-btn').setAttribute('aria-pressed', String(rideFxSoft));
  try { localStorage.setItem(RIDE_FX_KEY, rideFxSoft ? 'soft' : ''); } catch { /* ignore */ }
};
$('haptics-btn').setAttribute('aria-pressed', String(haptics.on));
$('haptics-btn').onclick = () => {
  haptics.on = !haptics.on;
  $('haptics-btn').setAttribute('aria-pressed', String(haptics.on));
  buzz(40); // preview
};

// Background music (off by default; the choice is remembered on this device).
const music = new Music();
const MUSIC_KEY = 'mk.music';
// Rooms with a sound of their own (a club, the K-POP café's video) follow
// the music switch: inside one, the switch turns that sound on or off.
// Each: { here(), on(), set(on) }.
const roomSounds = [];
const roomSound = () => roomSounds.find((r) => r.here());
const applyMusicBtn = () => {
  const on = roomSound()?.on() ?? music.on;
  $('music-btn').setAttribute('aria-pressed', String(on));
  $('music-btn').title = t(on ? 'hud.musicOn' : 'hud.musicOff');
};
const setMusic = async (on) => {
  const room = roomSound();
  if (room) room.set(on);
  else await music.setOn(on);
  try { localStorage.setItem(MUSIC_KEY, (room ? on : music.on) ? '1' : '0'); } catch { /* ignore */ }
  applyMusicBtn();
};
$('music-btn').onclick = () => setMusic(!(roomSound()?.on() ?? music.on));
// Walking into a place with music of its own while music is off: say so,
// once per place per visit to the game.
const musicOffSaid = new Set();
// (A moment after walking in, after the door's own greeting; still there.)
const musicOffNote = (place, still = () => true) => {
  if ((roomSound()?.on() ?? music.on) || musicOffSaid.has(place)) return;
  musicOffSaid.add(place);
  setTimeout(() => { if (still() && !(roomSound()?.on() ?? music.on)) shop.toast(t('hud.musicOffHere'), 5000); }, 2000);
};
applyMusicBtn();
onLanguageChange(applyMusicBtn);

// Music café LPs, the K-POP café and the cinemas. (game/music-cafe.js)
const musicCafe = createMusicCafe({
  $, applyMusicBtn, kpop, music, shop,
});
const { enterMusicCafe, enterKpopCafe, leaveMusicCafe, leaveKpopCafe, openLpPanel } = musicCafe;
// The record café's listening bar: headphones on, one song, only you hear
// it (game/listening-bar.js). It comes with the room builder (game/room-kit.js)
// and starts in the first room with listening stations; until then this
// stand-in answers for it.
const LISTEN_IDLE = { listening: null, station: null, position: 0, stop() {}, update() {} };
let listenBar = LISTEN_IDLE;
const listenCtx = {
  $, applyMusicBtn, music, shop, me: () => me, base: BASE,
  onChange: () => {
    action = STALE;
    // The headphones leave their stand while we wear them.
    for (const s of interior?.stations?.listening || []) if (s.rack) s.rack.visible = !s.npc && s !== listenBar.station;
    if (listenBar.station) me.root.rotation.y = listenBar.station.ry; // face the bar
  },
};
// Sinchon's live café: sing into your mic on the stage; only people in the
// café hear it. (game/live-stage.js)
const liveStage = createLiveStage({
  get interior() { return interior; }, get others() { return others; }, get net() { return net; }, get me() { return me; },
  get nickname() { return nickname; }, get sfx() { return sfx; },
  myId, safety, cloud, shop, music, applyMusicBtn, openPersonMenu: chat.openPersonMenu, testRoom: !!testRoom,
  standAt: (x, z, ry) => moveMeTo(activeScene, x, z, ry, cam.yaw), // (the camera stays put: you see your singer from the room)
});
// Ride shops: rides, repairs, tune-ups and skins (ui/bike-shop-ui.js),
// downloaded the first time a ride shop is opened.
const bikeShop = lazyPanel(() => import('./ui/bike-shop-ui.js').then(({ createBikeShop }) => createBikeShop({
  get riding() { return riding; }, get me() { return me; }, get wallet() { return wallet; }, $, garage,
  refreshWallet, shop,
})));
const applyRide = () => { if (riding === 1) me.setBike(1, garage.rideSpec()); };
const openBikeShop = (place) => bikeShop.openBikeShop(place);
// Restaurants: sit at a table, order, eat, share bites (src/game/dining.js).
const dining = createDining({
  get interior() { return interior; }, get seated() { return seated; }, get mode() { return mode; },
  get me() { return me; }, get clerk() { return clerk; }, get others() { return others; }, get net() { return net; },
  get safety() { return safety; }, get held() { return held; }, get wallet() { return wallet; },
  get shop() { return shop; }, get sfx() { return sfx; }, get canvas() { return canvas; }, get camera() { return camera; },
  missionEvent, refreshWallet, recordFood, setHeld, holdNew, handReady, openMenu,
  clearAction: () => { action = STALE; }, resendState: () => { lastSent = null; },
});
const { clearMeal, dineAction, updateMeal, nearPeerMeal, stealBite, onBitten, orderFood } = dining;
// Picnic mats on the Han River park lawn (src/game/picnic.js).
// The street's wooded parks (Seoul Forest) take picnic mats too: on the
// grass, off the paths, clear of trees, benches and sculptures.
// (lawn: an open picnic lawn with no trees, Yeouido's: one laid at an angle keeps its outline, mats lie square with it)
const streetLawns = map.areas.filter((a) => ((a.k === 'park' && a.trees) || a.lawn) && !a.noMat).map((a) => { // (noMat: not in a temple)
  if (a.lawn) return lawnFrom(a.p, !!a.oval); // (oval: mats stay inside its outline, not its box)
  const xs = a.p.map((q) => q[0]), zs = a.p.map((q) => q[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
});
const hills = (map.landmarks || []).filter((l) => ['hill', 'pond', 'greenhouse'].includes(l.type)) // (not on a slope, in a pond or in the greenhouse)
  .map((l) => [l.x, l.z, l.type === 'greenhouse' ? Math.hypot(l.w, l.d) / 2 : l.r || 13]);
const lawnBlocks = lawnObstacles.concat(hills);
const lawnRoads = map.roads.filter((r) => r.p.some(([x, z]) => streetLawns.some((l) => x > l.x0 - 40 && x < l.x1 + 40 && z > l.z0 - 40 && z < l.z1 + 40)));
const streetPicnic = streetLawns.length ? {
  scene, lawns: streetLawns, colliders: [], seats: streetSeats,
  blocked(r) {
    for (const [x, z, rad] of lawnBlocks) {
      const cx = Math.max(r.x0, Math.min(x, r.x1)), cz = Math.max(r.z0, Math.min(z, r.z1));
      if ((cx - x) ** 2 + (cz - z) ** 2 < rad * rad) return true;
    }
    for (const [x, z] of r.pts) if (collision.blocked(x, z, 0.15) || onAnyRoad(lawnRoads, x, z, 0.3)) return true;
    return false;
  },
} : null;
const picnic = createPicnic({
  get interior() { return interior; }, get mode() { return mode; }, get seated() { return seated; },
  get me() { return me; }, get others() { return others; }, get bag() { return bag; }, get shop() { return shop; },
  get myId() { return myId; }, get held() { return held; },
  standUp: () => standUp(), dropHeld: () => setHeld(null), clearAction: () => { action = STALE; }, resendState: () => { lastSent = null; },
}, streetPicnic);
// Sold or given away: it can't stay spread. (After the change settles: taking
// it out of the bag into the hand empties the bag a moment before the hand fills.)
bag.onChange(() => queueMicrotask(() => picnic.checkBag()));
// Fetch with your pet on the same picnic lawns (src/game/frisbee.js).
const frisbee = createFrisbee({
  get me() { return me; }, get pet() { return petCare.pet; }, get room() { return picnic.room; }, get others() { return others; },
  get seated() { return seated; }, get riding() { return riding; }, get bag() { return bag; }, get held() { return held; }, get shop() { return shop; },
  get sfx() { return sfx; }, toStreet: (x, z) => peerSpot(x, z), petName, clearAction: () => { action = STALE; },
  onPetBond: (id, kind) => petBond().then((b) => b.add(id, kind), () => {}),
  handEmpty: (empty) => me.setHeld(empty ? null : heldKind()), // the frisbee in hand is out being thrown
});
// Ginkgo trees: shake one for a stinky nut; step on a fallen nut and you
// smell for a while, worn like a perfume so others see it (src/game/ginkgo.js).
// Christmas on street trees in Seongsu, Hongdae and Itaewon, December only
// (game/xmas-trees.js, downloaded a few seconds in).
let xmasTrees = null;
setTimeout(() => import('./game/xmas-trees.js').then(({ createXmasTrees }) => {
  xmasTrees = createXmasTrees({ scene, crowns: treeCrowns, shops: storeData.filter((s) => s.category !== 'home' && s.at).map((s) => s.at), dark: () => darkness(), flat: (x, z) => slopeY(x, z) < 0.05 }); // (not with the size switch: Christmas is over before the move)
}).catch(() => {}), 4000);
// Light strings over an alley in each, and twelve kinds of dressing at the shop doors (game/xmas-streets.js).
let xmasStreets = null;
setTimeout(() => import('./game/xmas-streets.js').then(({ createXmasStreets }) => {
  if (!QUARTER) xmasStreets = createXmasStreets({ scene, map, fronts: storefronts.items, lowSpec, dark: () => darkness(), flat: (x, z) => slopeY(x, z) < 0.05 });
}).catch(() => {}), 4200);
// Street lamps, with the size switch (game/street-lamps.js).
let streetLamps = null;
if (QUARTER) setTimeout(() => import('./game/street-lamps.js').then(async ({ createStreetLamps }) => {
  streetLamps = await createStreetLamps({ scene, roads: map.roads, blocked: (x, z, r) => collision.blocked(x, z, r), trees: treeSpots, dark: () => darkness() });
  for (const o of streetLamps.group.children) farCull.add(o);
}).catch(() => {}), 1500);
// The real buildings between the districts, with the size switch (game/quarter-fill.js).
let quarterFill = null, laterHanok = null, alleyRise = null;
if (QUARTER) import('./game/alley-cam.js').then((m) => { alleyRise = m.alleyRise; }).catch(() => {});
if (QUARTER) import('./game/quarter-fill.js').then(({ createQuarterFill }) => {
  quarterFill = createQuarterFill({ scene, base: `${BASE}regions/${regionId}/quarter/fill/`, collision, lowSpec, places: map.quarterPlaces, onTile: nav.add, groundY: (x, z) => bukchonY(x, z) || slopeY(x, z) || naksanY(x, z) || northY(x, z) || namsanWalk.y(x, z) || hillY(map.landmarks, x, z) || oksu.y(x, z) || nanji.y(x, z) || 0 });
}).catch(() => {});
// The flags of the world over Itaewon's World Food Street, all year (game/world-flags.js).
let worldFlags = null;
setTimeout(() => import('./game/world-flags.js').then(({ createWorldFlags }) => { worldFlags = createWorldFlags({ scene, map }); }).catch(() => {}), 4300);
// The big tree on Seongsu Square that everyone decorates, one ornament a
// day, in December (game/square-tree.js, downloaded a few seconds in).
let squareTree = null;
if (square?.zone.tree) setTimeout(() => import('./game/square-tree.js').then(({ createSquareTree }) => {
  squareTree = createSquareTree({ scene, collision, labels: $('labels'), hud: $('hud'), at: square.zone.tree, cloud, name: () => nickname, toast: (m) => shop.toast(m), dark: () => darkness(), sfx, onHung: () => me.play('clap') });
}).catch(() => {}), 4500);
const ginkgo = createGinkgo({
  scene, trees: ginkgoSpots, get bag() { return bag; }, get me() { return me; }, t, get sfx() { return sfx; },
  toast: (m) => shop.toast(m),
  puff: (x, y, z, fx, big) => { scentFx.attach(activeScene); scentFx.puff(x, y, z, fx, big); },
  stink: () => {
    const fresh = myScent !== STINK_ID;
    scent.spray(STINK_ID, Date.now(), STINK_MS);
    myScent = STINK_ID; lastSent = null; // others see it at once
    const p = me.root.position;
    scentFx.attach(activeScene); scentFx.puff(p.x, p.y, p.z, STINK_FX, true);
    sfx.pop?.();
    if (fresh) { shop.toast(t('ginkgo.stepped')); showBubble(myLabel, $('labels'), '🤢', 2500); }
  },
});
// Snowballs and snowmen once the snow has settled (src/game/snowman.js,
// downloaded when it starts snowing: see the idle tick below).
// The street's ground at (x, z): the hills, yards and bridges you can stand on.
const streetY = (x, z) => drawnFloor.y(x, z, FEET + (hillY(map.landmarks, x, z) || yardY(map.landmarks, x, z) || terraceY(map.landmarks, x, z) || buskingGroundY(map.landmarks, x, z) || bukchonY(x, z) || slopeY(x, z) || namsanWalk.y(x, z) || naksanY(x, z) || northY(x, z) || nanji.y(x, z) || oksu.y(x, z) || hyeonchungwon.y(x, z) || bukhan.y(x, z) || gimpo.y(x, z) || hanBridges.y(x, z) || hanParkGround.y(x, z)));
const snowman = lazyPanel(() => import('./game/snowman.js').then(({ createSnowman }) => createSnowman({
  get mode() { return mode; }, get me() { return me; }, get others() { return others; }, get myId() { return myId; },
  get shop() { return shop; }, get scene() { return scene; },
  get depth() { return snowUniform.value; }, get snowing() { return weather.kind === 'snow'; },
  get onFoot() { return !riding && !seated; }, get look() { return myLook; },
  get heldKind() { return heldKind(); },
  groundY: (x, z) => streetY(x, z), // snowballs sit on the hills too (Namsan, Naksan, Bugaksan...)
  snowNews: () => { // the snow has settled: a snow duck maker for the bag (once), and the news
    const got = !bag.has('duckmold') && held?.kind !== 'duckmold' && bag.add({ kind: 'duckmold' });
    shop.toast(L(got ? SNOW_LABELS.snowNewsGot : SNOW_LABELS.snowNews));
  },
  send: (m) => net.sendEmote(m), blocked: (x, z, r) => collision.blocked(x, z, r),
  bubble: (text) => showBubble(myLabel, $('labels'), text), sfx: () => sfx,
  clearAction: () => { action = STALE; }, resendState: () => { lastSent = null; },
})), {
  tick: () => { if (snowUniform.value > 0 || weather.kind === 'snow') snowman.ready().catch(() => {}); },
  action: () => null, more: () => [], onMsg: () => {},
  sync: null, pose: null, speed: 1, holdSync: null, grabSync: null, duckSync: null, holding: null, busy: null,
});
// Station vending machines: cheap drinks that work like a coffee to go.
function buyVending(dr) {
  if (!handReady()) return;
  if (!wallet.spend(dr.price, { name: dr.name, at: interior?.store.name })) { shop.toast(fmt(L(DINE_TEXT.poor), { n: dr.price })); return; }
  refreshWallet();
  sfx.pop?.();
  holdNew({ kind: 'coffee', sips: COFFEE_SIPS, name: localName(dr.name, 'en') });
  $('lp-panel').hidden = true;
  shop.toast(fmt(L(VENDING_TEXT.got), { name: `${dr.icon} ${localName(dr.name, getLanguage())}` }));
}
function openVending() {
  const root = $('lp-panel');
  delete root.dataset.club;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const x = el('button', 'sheet-x', '✕');
  x.onclick = () => { root.hidden = true; };
  const list = el('div', 'lp-list');
  const lang = getLanguage();
  for (const dr of VENDING_DRINKS) {
    const row = el('div', 'lp-row menu-row');
    const text = el('span', 'lp-text');
    text.append(el('strong', null, `${dr.icon} ${localName(dr.name, lang)}`), el('small', 'menu-price', `🪙 ${dr.price}`));
    const b = el('button', 'chip', L(VENDING_TEXT.buy));
    b.onclick = () => buyVending(dr);
    row.append(text, b);
    list.append(row);
  }
  root.replaceChildren(x, el('strong', 'wallet-title', '🥤 ' + L(VENDING_TEXT.open)), el('p', 'fine', L(VENDING_TEXT.note)), list);
  root.hidden = false;
}
// The route map pillar in a station: walk up to it to see the map up close.
function openRouteMap() {
  const rm = interior?.subway?.routeMap;
  if (!rm) return;
  const root = $('route-panel');
  const x = document.createElement('button');
  x.className = 'sheet-x'; x.textContent = '✕';
  x.onclick = () => { root.hidden = true; };
  const title = document.createElement('strong');
  title.className = 'wallet-title';
  title.textContent = '🗺️ ' + L(ROUTE_MAP_TEXT.title);
  const img = document.createElement('img');
  img.src = rm.canvas.toDataURL();
  img.alt = L(ROUTE_MAP_TEXT.title);
  // The map is tall: it fills the panel's width and scrolls up and down,
  // starting at your station.
  const wrap = document.createElement('div');
  wrap.className = 'route-scroll';
  wrap.append(img);
  root.replaceChildren(x, title, wrap);
  // Seoul Station: the way into its escape room, its own interior behind the station (as enterHaunted).
  // Operators only for now (as the server says for the signed-in game: escape_room_defs.ops_only, supabase/158).
  if (interior.store.subway?.id === 'seoul-station' && (onlineOp || testRoom)) import('./game/last-train-entry.js').then((m) => m.addEntry(root, wrap, { t, enter: (store) => {
    if (mode !== 'store' || interior?.store.subway?.id !== 'seoul-station' || performance.now() < hauntSwitching) return;
    hauntSwitching = performance.now() + 700;
    root.hidden = true;
    const front = interior.front;
    standUp();
    for (const o of [clerk, ...(interior.patronNpcs || []), ...(interior.visitorNpcs || [])]) if (o) { o.tag.style.display = 'none'; o.bubble?.remove(); o.bubble = null; }
    enterStore({ ...front, store, parkFront: front });
    hauntFade();
  } }), () => {});
  root.hidden = false;
  const fit = () => { if (rm.here && wrap.scrollHeight > wrap.clientHeight) wrap.scrollTop = rm.here[1] / rm.canvas.height * img.clientHeight - wrap.clientHeight / 2; };
  if (img.complete) fit(); else img.onload = fit;
}
const nearRouteMap = (p) => {
  const rm = interior?.subway?.routeMap;
  return rm && Math.abs(p.x - rm.x) < 1.8 && Math.abs(p.z - rm.z) < 1.4;
};
function openMenu() {
  const root = $('lp-panel');
  delete root.dataset.club;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const x = el('button', 'sheet-x', '✕');
  x.onclick = () => { root.hidden = true; };
  const list = el('div', 'lp-list');
  const lang = getLanguage();
  for (const pr of interior.store.products) {
    const row = el('div', 'lp-row menu-row');
    const text = el('span', 'lp-text');
    text.append(el('strong', null, `${foodIcon(pr.model)} ${localName(pr.name, lang)}`));
    if (pr.desc) text.append(el('small', null, localName(pr.desc, lang)));
    text.append(el('small', 'menu-price', `🪙 ${coinPrice(pr.price)}`));
    const btns = el('span', 'bike-btns');
    const here = el('button', 'chip', '🍽️ ' + L(DINE_TEXT.here));
    here.onclick = () => orderFood(pr, false);
    const go = el('button', 'chip', '🥡 ' + L(DINE_TEXT.togo));
    go.onclick = () => orderFood(pr, true);
    btns.append(here, go);
    row.append(text, btns);
    list.append(row);
  }
  root.replaceChildren(x, el('strong', 'wallet-title', '📖 ' + localName(interior.store.name, lang) + ' · ' + L(DINE_TEXT.menu)), el('p', 'fine', L(DINE_TEXT.note)), list);
  root.hidden = false;
}

// Itaewon clubs: genre playlists on a shared clock. (game/clubs.js)
const clubs = createClubs({
  $, applyMusicBtn, music, shop, setMusic,
});
roomSounds.push(clubs.sound, musicCafe.kpopSound);
const { enterClub, leaveClub, CLUB_TEXT, openClubPanel, clubPulse } = clubs;
let musicWanted = false;
try { musicWanted = localStorage.getItem(MUSIC_KEY) === '1'; } catch { /* ignore */ }
if (musicWanted) {
  // Browsers only allow sound after a tap or key press.
  const resume = async () => {
    removeEventListener('pointerdown', resume);
    removeEventListener('keydown', resume);
    if (!music.on && !roomSound()) { await music.setOn(true); applyMusicBtn(); } // (a club or the K-POP café has its own)
  };
  addEventListener('pointerdown', resume);
  addEventListener('keydown', resume);
}

// Guidance to a zone or store.
let guide = null;
let routeTimer = 0, routeLen = 0;
let routePoly = null; // the current route along the streets
// Auto-walk: follow the route without steering. Any stick/key input stops it.
let autoWalk = false;
const autoSide = { t: 0, dir: 1, stuck: 0 }; // side-step when walking into a wall
function setAutoWalk(on) {
  autoWalk = !!on && !!guide && riding !== 3;
  $('guide-auto').classList.toggle('on', autoWalk);
  $('guide-auto-label').textContent = t(autoWalk ? 'guide.autoStop' : 'guide.auto');
  if (autoWalk) { routeTimer = 0; manualCamT = 0; }
}
$('guide-auto').onclick = () => setAutoWalk(!autoWalk);
let afterSubway = null; // where the guide goes on to once you get off the subway (the map's 🚇 way, ui/map-view.js)
function setGuide(g) {
  guide = g;
  afterSubway = g?.next || null;
  if (onboard >= 2) $('info-hint').hidden = true; // a way is chosen: the info centre card would cover the guide bar
  routePoly = null; // plan a new route
  $('guide').hidden = !guideHere();
  routeTimer = 0; // draw the route on the next frame (the camera stays as it is: the line shows the way)
}
// (a guide with `room` leads to something inside Seoul Forest's room, any other along the streets)
const guideHere = () => !!guide && (guide.room ? !!interior?.forest : mode === 'street');
function clearGuide() {
  guide = null;
  routePoly = null;
  setAutoWalk(false);
  $('guide').hidden = true;
  routeLine.clear();
}
$('guide-x').onclick = clearGuide;

// The full map (ui/map-view.js) downloads the first time it is opened.
const mapView = lazyPanel(async () => new (await import('./ui/map-view.js')).MapView({
  root: $('map-panel'),
  map,
  seoul: await seoulPromise,
  zones: zones.signs,
  stores: storefronts.items.filter((i) => !i.alt), // (alt: a place's second door, core/storefronts.js)
  marks: subwayStations.flatMap((sub, s) => sub.exits.map((ex, i) => {
    const [x, z] = toWorld(ex, 0, -PIT.l / 2);
    const go = outsideOf(ex); // guidance ends on the pavement just outside the stairs
    return {
      x, z, icon: '🚇', color: '#5d6470', // one colour for every line for now (no transfers to think about)
      station: s, name: stationStores[s].name, go: { x: go.x, z: go.z },
      label: () => `${localName(stationStores[s].name, getLanguage())} ${ex.n ?? i + 1}`, group: () => localName(stationStores[s].name, getLanguage()),
    };
  })),
  getPlayers: () => {
    const op = openParkHere(), here = mode === 'street' || !!interior?.forest; // (an open-air park: where I am on its lawn, in the street's metres; Seoul Forest's room lies where the map has it)
    const pos = here ? me.root.position : op ? myPlace() : interior.front.door;
    return {
      me: { x: pos.x, z: pos.z, ry: here ? me.root.rotation.y : op ? me.root.rotation.y + op.ry : interior.front.group.rotation.y },
      // Only friends get a dot (by name, like gifts); everyone is still seen on the street.
      others: outdoors() ? others.list().filter((o) => !friendsOnlyMap || !!streetFriend?.(String(o.name ?? '').trim())) : [],
    };
  },
  onGuide: (g) => {
    if (interior?.forest && [...interior.forest.items, todayPeople?.roomGoal()].some((l) => l?.x === g.x && l.z === g.z)) g = { ...g, room: true }; // (it is in here)
    else if (mode === 'store') leaveStore();
    setGuide(g);
  },
  onTaxi: (dest) => rideTaxi(dest),
  // 🚲 on the place card: guided there on your own bike (on it already: as you are)
  onBike: (g) => { if (mode === 'store') leaveStore(); setGuide(g); if (!riding) setRiding(true); },
  bikeSpeed: () => garage.speed() * BIKE_K * PACE_K * gear.k, // (the card's bike time: core/trip-times.js)
  noTaxi: () => taxiCantCome(), // why not, in words (inside a shop, or far from any road a car can use): the map says it
}), { hide: () => {}, tick: () => {}, _guAt: undefined });

// Minimap in the street's top-left corner; tap it for the full map. (game/minimap.js)
let minimap = null;
let minimapAlways = false; // Settings › Game settings (game/screen-layout.js); otherwise only while guided
import('./game/minimap.js').then(({ createMinimap }) => {
  minimap = createMinimap({
    hud: $('hud'), map, open: () => $('map-btn').click(),
    getMe: () => ({ x: me.root.position.x, z: me.root.position.z, ry: me.root.rotation.y }),
    getYaw: () => cam.yaw, getGuide: () => guide, getRoute: () => routePoly, visible: () => mode === 'street' && !subway.metro && (minimapAlways || !!guide),
  });
}).catch(() => { /* no minimap: the Map button still works */ });

// Taxi rides to a picked place on the map. (game/taxi.js, downloaded at the
// first ride, or when a friend asks to share theirs.)
// Why no taxi can come for you here (core/taxi.js), in words, or null.
const taxiCantCome = () => { const p = myPlace(), k = whyNoTaxi({ outdoors: outdoors(), mountain: mode === 'street' && bukhan.on(p.x, p.z), roads: map.roads, x: p.x, z: p.z }); return k && t(k); };
const taxi = lazyPanel(() => import('./game/taxi.js').then(({ createTaxi }) => createTaxi({
  get map() { return map; }, get mode() { return mode; }, get me() { return me; },
  get interior() { return interior; }, get wallet() { return wallet; }, get riding() { return riding; }, $,
  get others() { return others; }, get net() { return net; }, safety, place: () => myPlace(), outdoors: () => outdoors(),
  clearGuide, findFreeSpot, input, leaveStore, mapView, missionEvent, moveMeTo, myLabel, refreshWallet, scene,
  setGuide, setRiding, shop, shops: () => storefronts.items,
  noTaxiHere: () => taxiCantCome(),
  // The shop or place nearest (x, z), for a shared taxi's "going to …".
  placeName: (x, z) => {
    let best = null, bd = 80;
    for (const it of storefronts.items) {
      const d = Math.hypot(it.door.x - x, it.door.z - z);
      if (d < bd) { bd = d; best = it.store; }
    }
    return best && localName(best.name, getLanguage());
  },
})), { inCab: () => false, skipFrame: () => false, onLeave: () => {} });
const rideTaxi = (dest) => taxi.rideTaxi(dest);
$('map-btn').onclick = () => {
  if (mode === 'store' && (interior?.store?.workshop === 'arctic' || interior?.store?.arcticDoor || interior?.airCabin)) { arctic.showMap(); return; } // (Rovaniemi's own map: game/arctic-map.js)
  const pos = interior?.forest ? me.root.position : myPlace();
  mapView.show(pos.x, pos.z);
};
// Bukchon Hanok Village's information centre (a step of the new player's trip, below), and
// the cards that trip shows. "Back to the guide" puts you beside the square guide.
const FIRST_TAXI = { x: -1522.5, z: -916.3 }; // Bukchon's information centre on Gyedong-gil, up from Anguk Station (stores.json info-bukchon)
function firstTaxiCard(lines, buttons) {
  const box = $('info-hint');
  const actions = document.createElement('div');
  actions.className = 'order-actions';
  for (const [cls, label, run] of buttons) {
    const b = document.createElement('button');
    b.className = cls;
    b.textContent = label;
    b.onclick = () => { box.hidden = true; run(); };
    actions.append(b);
  }
  const p = document.createElement('p');
  p.textContent = lines;
  box.replaceChildren(p, actions);
  box.hidden = false;
}
// The new player's first errand (core/quests.js STARTER 'trip', steps in
// TRIP): a little tour. Take out the bike, ride to Seongsu Station, get off
// (no bikes on the stairs), one stop to Seoul Forest and a walk in the park,
// the train on to Anguk, up into Bukchon, a walk to Cheonggyecheon; then a
// free taxi back to the square guide. New players, who start in Bukchon,
// get BUKCHON_TRIP instead: the Open House, Anguk Station, the train to
// Seongsu and up to the square guide. Each step
// shows its line on the ground; "Later" moves on to the next errand.
const TRIP_CARD = {
  home: { en: "🚕 Back in Seongsu! Tell the guide you made it.", ko: "🚕 성수에 돌아왔어요! 안내원에게 보고해요.", ja: "🚕 聖水に戻ってきた！案内係に報告しよう。", zh: "🚕 回到圣水了！去向导那里汇报吧。", es: "🚕 ¡De vuelta en Seongsu! Avisa al guía.", id: "🚕 Kembali di Seongsu! Lapor ke pemandu.", ar: "🚕 عدت إلى سونغسو! أبلغ المرشد.", vi: "🚕 Đã về Seongsu! Báo cho người hướng dẫn nhé.", fr: "🚕 De retour à Seongsu ! Va le dire au guide.", pt: "🚕 De volta a Seongsu! Avise o guia que você chegou.", th: "🚕 กลับถึงซองซูแล้ว! ไปรายงานไกด์กัน" },
  taxi: { en: "🚕 Free taxi to Seongsu", ko: "🚕 무료 택시로 성수 가기", ja: "🚕 無料タクシーで聖水へ", zh: "🚕 坐免费出租车回圣水", es: "🚕 Taxi gratis a Seongsu", id: "🚕 Taksi gratis ke Seongsu", ar: "🚕 سيارة أجرة مجانية إلى سونغسو", vi: "🚕 Taxi miễn phí về Seongsu", fr: "🚕 Taxi gratuit pour Seongsu", pt: "🚕 Táxi grátis para Seongsu", th: "🚕 แท็กซี่ฟรีกลับซองซู" },
  offer: { en: "🚲 Let's take a little trip! First, take out your bike.", ko: "🚲 작은 여행을 떠나 봐요! 먼저 자전거를 꺼내요.", ja: "🚲 ちょっと旅に出よう！まずは自転車を出して。", zh: "🚲 来一次小旅行吧！先把自行车拿出来。", es: "🚲 ¡Hagamos un pequeño viaje! Primero, saca tu bici.", id: "🚲 Ayo jalan-jalan sebentar! Pertama, keluarkan sepedamu.", ar: "🚲 لنقم برحلة صغيرة! أولًا، أخرج دراجتك.", vi: "🚲 Cùng làm một chuyến đi nhỏ nhé! Trước tiên, lấy xe đạp ra.", fr: "🚲 Partons pour une petite balade ! D'abord, sors ton vélo.", pt: "🚲 Vamos fazer uma pequena viagem! Primeiro, pegue sua bicicleta.", th: "🚲 ไปเที่ยวทริปเล็กๆ กัน! ก่อนอื่นเอาจักรยานออกมา" },
  bike: { en: "🚲 Take out my bike", ko: "🚲 자전거 꺼내기", ja: "🚲 自転車を出す", zh: "🚲 拿出自行车", es: "🚲 Sacar mi bici", id: "🚲 Keluarkan sepeda", ar: "🚲 أخرج دراجتي", vi: "🚲 Lấy xe đạp", fr: "🚲 Sortir mon vélo", pt: "🚲 Pegar minha bicicleta", th: "🚲 เอาจักรยานออกมา" },
  later: { en: "Later", ko: "나중에", ja: "あとで", zh: "以后再说", es: "Más tarde", id: "Nanti saja", ar: "لاحقًا", vi: "Để sau", fr: "Plus tard", pt: "Depois", th: "ไว้ทีหลัง" },
  getOff: { en: "🚲 No bikes on the stairs! Get off here and walk down to the trains.", ko: "🚲 계단에는 자전거를 못 가지고 가요! 여기서 내려서 걸어 내려가요.", ja: "🚲 階段は自転車では通れないよ！ここで降りて歩いて下りよう。", zh: "🚲 楼梯上不能骑车！在这里下车，走下去坐车吧。", es: "🚲 ¡No se puede bajar en bici! Bájate aquí y baja a pie hasta los trenes.", id: "🚲 Sepeda tidak boleh di tangga! Turun di sini dan jalan kaki ke kereta.", ar: "🚲 لا دراجات على الدرج! انزل هنا وامشِ إلى القطارات.", vi: "🚲 Không đi xe đạp xuống cầu thang được! Xuống xe ở đây và đi bộ xuống tàu.", fr: "🚲 Pas de vélo dans l'escalier ! Descends ici et va à pied jusqu'aux trains.", pt: "🚲 Nada de bicicleta na escada! Desça aqui e vá a pé até os trens.", th: "🚲 ห้ามจักรยานลงบันได! ลงตรงนี้แล้วเดินลงไปขึ้นรถไฟ" },
  off: { en: "🚲 Get off", ko: "🚲 내리기", ja: "🚲 降りる", zh: "🚲 下车", es: "🚲 Bajarme", id: "🚲 Turun", ar: "🚲 انزل", vi: "🚲 Xuống xe", fr: "🚲 Descendre", pt: "🚲 Descer", th: "🚲 ลงจากรถ" },
  wrongStop: { en: "This is {name}. Get off at {stop}!", ko: "여기는 {name}이에요. {stop}에서 내려요!", ja: "ここは{name}。{stop}で降りてね！", zh: "这里是{name}。请在{stop}下车！", es: "Esto es {name}. ¡Bájate en {stop}!", id: "Ini {name}. Turun di {stop}!", ar: "هذه {name}. انزل في {stop}!", vi: "Đây là {name}. Hãy xuống ở {stop}!", fr: "C'est {name}. Descends à {stop} !", pt: "Aqui é {name}. Desça em {stop}!", th: "ที่นี่คือ {name} ลงที่ {stop} นะ!" },
  done: { en: "🏮 This is Cheonggyecheon! Last step: the taxi back to Seongsu is on us. Then tell the square guide for your coins.", ko: "🏮 여기가 청계천이에요! 마지막은 무료 택시로 다시 성수로 돌아가요. 광장 안내원에게 보고하면 보상을 받아요.", ja: "🏮 ここが清渓川！最後は無料タクシーで聖水へ戻ろう。広場の案内係に報告するとご褒美がもらえるよ。", zh: "🏮 这里就是清溪川！最后一步：坐免费出租车回圣水，向广场向导汇报领取奖励。", es: "🏮 ¡Esto es Cheonggyecheon! Último paso: el taxi de vuelta a Seongsu es gratis. Luego avisa al guía de la plaza para cobrar.", id: "🏮 Ini Cheonggyecheon! Langkah terakhir: taksi gratis kembali ke Seongsu. Lalu lapor ke pemandu alun-alun untuk hadiahmu.", ar: "🏮 هذا تشونغيتشون! الخطوة الأخيرة: سيارة أجرة مجانية للعودة إلى سونغسو. ثم أبلغ مرشد الساحة لتأخذ مكافأتك.", vi: "🏮 Đây là Cheonggyecheon! Bước cuối: taxi miễn phí về lại Seongsu. Rồi báo cho người hướng dẫn quảng trường để nhận thưởng.", fr: "🏮 Voici Cheonggyecheon ! Dernière étape : le taxi du retour à Seongsu est offert. Ensuite, va voir le guide de la place pour ta récompense.", pt: "🏮 Aqui é Cheonggyecheon! Último passo: o táxi de volta a Seongsu é por nossa conta. Depois avise o guia da praça para ganhar suas moedas.", th: "🏮 ที่นี่คือชองกเยชอน! ขั้นสุดท้าย: นั่งแท็กซี่ฟรีกลับซองซู แล้วรายงานไกด์ประจำลานเพื่อรับรางวัล" },
};
const tripStep = () => (quests.active?.kind === 'trip' ? tripOf(quests.active)[quests.active.stage | 0]?.step || 'done' : null);
const fromBukchon = () => quests.active?.route === 'bukchon'; // the trip from the welcome guide (core/quests.js BUKCHON_TRIP)
// Through the Open House's gate (data/bukchon.js openHouse.box, district metres).
const bkOffset = (region.districts || []).find((d) => d.id === BUKCHON.district)?.offset || null;
const inOpenHouse = (x, z) => {
  if (!bkOffset) return false;
  const [x0, z0, x1, z1] = BUKCHON.openHouse.box, lx = x - bkOffset[0], lz = z - bkOffset[1];
  return lx > Math.min(x0, x1) && lx < Math.max(x0, x1) && lz > Math.min(z0, z1) && lz < Math.max(z0, z1);
};
// The pavement outside the subway exit nearest (x, z).
function nearestSubwayExit(x, z) {
  let best = null, bd = Infinity;
  for (const [s, sub] of subwayStations.entries()) for (const ex of sub.exits) {
    const go = outsideOf(ex), d = Math.hypot(go.x - x, go.z - z);
    if (d < bd) { bd = d; best = { kind: 'subway', id: stationStores[s].id, x: go.x, z: go.z, label: localName(stationStores[s].name, getLanguage()), d }; }
  }
  return best;
}
const zonePlace = (id) => { const z = zones.items.find((i) => i.zone.id === id); return z && { kind: 'zone', id, x: z.x, z: z.z, label: localName(z.zone.name, getLanguage()) }; };
// Where this step of the trip happens (null: nothing to walk to).
function tripPlace(step) {
  const here = myPlace();
  if (step === 'forest') return zonePlace('A-7');
  if (step === 'station' || step === 'stationNear' || step === 'angukWalk' || step === 'down') return nearestSubwayExit(here.x, here.z);
  if (step === 'forestStop' || step === 'anguk' || step === 'seongsuStop') return mode === 'street' ? nearestSubwayExit(here.x, here.z) : null;
  if (step === 'bukchon') return { kind: 'zone', id: 'bukchon', x: FIRST_TAXI.x, z: FIRST_TAXI.z, label: L(FIRST_TAXI_TEXT.place) };
  if (step === 'cheonggye') return zonePlace('B-2');
  if (step === 'square') return zonePlace('A-1');
  if (step === 'openHouse' && bkOffset) { // just inside its gate
    const [gx, gz] = BUKCHON.openHouse.gate;
    return { kind: 'zone', id: 'open-house', x: bkOffset[0] + gx, z: bkOffset[1] + gz - 3, label: L(TRIP_TEXT.openHouse) };
  }
  return null;
}
let tripShown = null, tripGuided = null, tripCard = null; // the step last announced / given a line; its card
function offerTrip(npc) {
  tripShown = tripStep();
  const first = fromBukchon() && tripShown === 'openHouse'; // (the trip from Bukchon starts on foot)
  if (tripShown !== 'bike' && !first) { tripGuided = null; return; } // (picked up again by tripTick)
  firstTaxiCard(L(first ? BUKCHON_TRIP_CARD.offer : TRIP_CARD.offer), [
    first ? ['primary', L(BUKCHON_TRIP_CARD.go), () => { tripGuided = null; tripTick(); }] : ['primary', L(TRIP_CARD.bike), () => setRiding(1)],
    ['chip', L(TRIP_CARD.later), () => {
      if (!tripStep() || !quests.skipStarter()) return;
      if (guide) clearGuide();
      talkToGuide(npc); // the next errand
    }],
  ]);
  tripCard = $('info-hint').firstChild;
}
// A step was done: say the next one, and draw its line.
function onTripStep() {
  const step = tripStep();
  if (!step || step === tripShown) return;
  tripShown = step;
  tripGuided = null;
  if (guide?.kind === 'subway' || guide?.kind === 'zone') clearGuide();
  if (step === 'done') {
    if (tripCard && $('info-hint').firstChild === tripCard) $('info-hint').hidden = true;
    sfx.pop?.();
    me.play('cheer');
    const route = quests.active?.route;
    if (route === 'bukchon' || route === 'toBukchon') { // on Seongsu Square, or at Bukchon's Information Center: a guide is right here
      firstTaxiCard(L(route === 'bukchon' ? BUKCHON_TRIP_CARD.done : BUKCHON_TRIP_CARD.arrived), [['primary', L(BUKCHON_TRIP_CARD.find), () => { const here = myPlace(), g = nearestGuidePlace(here.x, here.z); if (g) setGuide(g); }]]);
    } else tripTaxiCard();
    return;
  }
  if (tripCard && $('info-hint').firstChild === tripCard) $('info-hint').hidden = true; // the last step's card
  if (step === 'down' && riding) {
    firstTaxiCard(L(TRIP_CARD.getOff), [['primary', L(TRIP_CARD.off), () => setRiding(0)]]);
    tripCard = $('info-hint').firstChild;
  } else shop.toast(L(TRIP_TEXT[step]));
  tripTick();
}
// The trip's end: a free taxi back to the square guide (or look around and
// report to any guide later).
function tripTaxiCard() {
  firstTaxiCard(L(TRIP_CARD.done), [
    ['primary', L(TRIP_CARD.taxi), () => {
      if (!squareNpc) return;
      if (mode === 'store') leaveStore();
      const g = squareNpc.ch.root, sx = Math.cos(g.rotation.y), sz = -Math.sin(g.rotation.y);
      taxi.rideFree({ x: g.position.x + sx * 3, z: g.position.z + sz * 3, label: t('quest.guide') }, () => shop.toast(L(TRIP_CARD.home)));
    }],
    ['chip', L(FIRST_TAXI_TEXT.look), () => {}],
  ]);
}
// Twice a second: the trip's places reached, and its line once per step.
function tripTick() {
  const step = tripStep();
  if (!step || step === 'done') return;
  const p = me.root.position, near = (pl, r) => pl && mode === 'street' && Math.hypot(pl.x - p.x, pl.z - p.z) < r;
  if (step === 'bike' && (riding === 1 || riding === 2)) missionEvent('bike'); // (already on one)
  else if (step === 'forest' && near(zonePlace('A-7'), 30)) missionEvent('place', 'A-7');
  else if ((step === 'station' || step === 'stationNear' || step === 'angukWalk') && near(nearestSubwayExit(p.x, p.z), 10)) missionEvent('place', 'subway');
  else if (step === 'openHouse' && mode === 'street' && inOpenHouse(p.x, p.z)) missionEvent('place', 'open-house');
  else if (step === 'square' && near(zonePlace('A-1'), 20)) missionEvent('place', 'A-1');
  else if (step === 'down' && mode === 'store' && interior?.store?.category === 'station') missionEvent('subwayIn');
  else if (step === 'bukchon' && near(tripPlace('bukchon'), 20)) missionEvent('place', 'bukchon');
  else if (step === 'cheonggye' && near(zonePlace('B-2'), 35)) missionEvent('place', 'B-2');
  if (tripStep() !== step) return; // (moved on: onTripStep took care of it)
  if (mode === 'street' && tripGuided !== step) {
    const pl = tripPlace(step);
    // (not when already there: a line would also hide the "get off" card)
    if (pl && Math.hypot(pl.x - p.x, pl.z - p.z) > 15) { tripGuided = step; setGuide(pl); }
  }
}
setInterval(tripTick, 500);
function subwayArrived(k) {
  const id = stationStores[k].subway?.id;
  missionEvent('subway', id);
  if (afterSubway) setGuide(afterSubway);
  const want = quests.active?.kind === 'trip' && tripOf(quests.active)[quests.active.stage | 0];
  const stop = want?.on === 'subway' && want.target !== id && stationStores.find((st) => st.subway?.id === want.target);
  if (stop) shop.toast(fmt(L(TRIP_CARD.wrongStop), { name: localName(stationStores[k].name, getLanguage()), stop: localName(stop.name, getLanguage()) }));
}
// Where I am on the street map (inside: the door I came in by).
function myPlace() {
  if (openParkHere()) { const [x, z] = myWorldSpot(); return { x, z }; } // (an open-air park: where I am on it)
  if (mode === 'street' || !interior?.front?.door) return me.root.position;
  return interior.front.door;
}
// Every guide who hands out errands: the square guide, and the game guide
// at each Information Center. The nearest one, for "go and see a guide".
function nearestGuidePlace(x, z) {
  const out = [];
  if (squareNpc) out.push({ kind: 'npc-guide', id: 'square-guide', x: squareNpc.ch.root.position.x, z: squareNpc.ch.root.position.z, label: t('quest.guide') });
  if (welcomeNpc) out.push({ kind: 'npc-guide', id: 'welcome-guide', x: welcomeNpc.ch.root.position.x, z: welcomeNpc.ch.root.position.z, label: t('quest.welcomeGuide') });
  for (const it of storefronts.items) if (it.store.workshop === 'info') out.push({ kind: 'store', id: it.store.id, x: it.door.x, z: it.door.z, label: localName(it.store.name, getLanguage()) });
  let best = null, bd = Infinity;
  for (const g of out) { const d = Math.hypot(g.x - x, g.z - z); if (d < bd) { bd = d; best = g; } }
  return best;
}
// Low on coins: point at the nearest guide for a paid errand (not more often
// than every 10 minutes, and only while there are errands left today).
const LOW_COINS = 5000; // won: about three subway fares
let lowCoinsAt = -Infinity, lastCoins = null;
function checkLowCoins() {
  const c = wallet.coins, prev = lastCoins;
  lastCoins = c;
  if (prev == null || c >= prev || c >= LOW_COINS) return; // only when spending takes you under
  if (onboard < 2 || Date.now() - lowCoinsAt < 10 * 60 * 1000) return;
  if (!quests.active && !quests.left) return; // nothing to give out today
  lowCoinsAt = Date.now();
  setTimeout(() => {
    if (!$('info-hint').hidden) { lowCoinsAt = -Infinity; return; } // something else on the card: next time
    firstTaxiCard(L(LOW_TEXT.hint), [
      ['primary', L(LOW_TEXT.go), () => { const here = myPlace(), g = nearestGuidePlace(here.x, here.z); if (!g) return; if (interior) leaveStore(); setGuide(g); }],
      ['chip', L(TRIP_CARD.later), () => {}],
    ]);
  }, 1500); // after the purchase toast
}
// Action button (and E / Space key).
const moveRef = { yaw: 0, stick: null };
function runAction() {
  if (!action || heli.busy || tunnel.busy) return; // (in the helicopter Space climbs: no doors from up there)
  action.run();
}
// A tap with a second finger while the first one is still on the joystick
// gives no click on phones (only the first finger's touch makes clicks), so
// "enter", "hop on" and the rest did nothing for people walking up to a shop
// with their thumb still down. Act on the touch itself; mouse and keyboard
// keep the plain click.
let actionTouchAt = -1e9;
$('action-btn').addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  e.preventDefault();
  actionTouchAt = performance.now();
  runAction();
});
$('action-btn').onclick = () => { if (performance.now() - actionTouchAt > 700) runAction(); };
// On a keyboard the action button shows its key, and Space works like E:
// walk up to a shop and press either to go in.
function setActionLabel(label, choices = 0) {
  const btn = $('action-btn');
  btn.textContent = label;
  btn.classList.toggle('has-more', choices > 1);
  btn.setAttribute('aria-haspopup', choices > 1 ? 'menu' : 'false');
  if (choices > 1) {
    const more = document.createElement('b');
    more.className = 'action-more';
    more.textContent = `+${choices - 1} ▾`;
    btn.append(more);
  }
  if (input.isTouch) return;
  const k = document.createElement('kbd');
  k.textContent = 'E';
  btn.append(k);
}

// The chooser: when several actions are in reach at once, a tap on the
// action button (or E) lists them all above it. Tap one, or press its number.
// A choice with sub (my pet: pat + its tricks) opens its own list in place.
const chooser = { open: false, sig: '', pick: 0, sub: null };
const chooserOpts = () => (chooser.sub ? action?.opts?.find((o) => o.gid === chooser.sub)?.sub : action?.opts);
function closeChooser() {
  if (!chooser.open) return;
  chooser.open = false;
  chooser.sub = null;
  chooser.sig = '';
  $('action-menu').hidden = true;
  $('action-btn').setAttribute('aria-expanded', 'false');
}
function toggleChooser() {
  if (chooser.open) { closeChooser(); return; }
  if (!action?.opts) return;
  chooser.open = true;
  chooser.pick = 0;
  chooser.sub = null;
  $('action-btn').setAttribute('aria-expanded', 'true');
  syncChooser();
}
function runChoice(i) {
  const o = chooserOpts()?.[i];
  if (o?.sub) { chooser.sub = o.gid; chooser.pick = 0; chooser.sig = ''; syncChooser(); return; }
  closeChooser();
  if (!o) return;
  o.run();
  action = STALE; // refresh the button after whatever that did
}
// Keep the open list in step with what is in reach: rebuild it when the
// choices change, and close it when only one (or none) is left.
function syncChooser() {
  if (!chooser.open) return;
  const opts = chooserOpts();
  if (!opts) { closeChooser(); return; }
  const sig = action.key + '\0' + chooser.sub + '\0' + getLanguage();
  if (sig === chooser.sig) return;
  // Keep the same choice highlighted when the list shifts under it.
  const was = chooser.keys?.[chooser.pick];
  chooser.sig = sig;
  chooser.keys = opts.map((o) => o.key);
  chooser.pick = Math.max(0, chooser.keys.indexOf(was));
  const menu = $('action-menu');
  menu.innerHTML = '';
  const head = document.createElement('p');
  head.className = 'action-menu-head';
  head.textContent = chooser.sub ? action.opts.find((o) => o.gid === chooser.sub).label.replace(/ ▸$/, '') : L(CHOOSER_TEXT);
  menu.append(head);
  opts.forEach((o, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    b.className = 'action-choice' + (i === chooser.pick ? ' on' : '');
    if (!input.isTouch) {
      const k = document.createElement('kbd');
      k.textContent = String(i + 1);
      b.append(k);
    }
    const span = document.createElement('span');
    span.textContent = o.label;
    b.append(span);
    // Same as the action button: act on the touch itself, so a second
    // finger works while the first one is still on the joystick.
    let touchAt = -1e9;
    b.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      e.preventDefault();
      touchAt = performance.now();
      runChoice(i);
    });
    b.onclick = () => { if (performance.now() - touchAt > 700) runChoice(i); };
    menu.append(b);
  });
  menu.hidden = false;
}
function highlightChoice(i) {
  const items = $('action-menu').querySelectorAll('.action-choice');
  if (!items.length) return;
  chooser.pick = (i + items.length) % items.length;
  items.forEach((b, j) => b.classList.toggle('on', j === chooser.pick));
}
// A tap anywhere else closes the list (the joystick and the camera keep working).
document.addEventListener('pointerdown', (e) => {
  if (chooser.open && !e.target.closest?.('#action-menu, #action-btn')) closeChooser();
}, true);
// While the list is open, keys pick from it: numbers, arrows, and E / Enter /
// Space for the highlighted one, Esc to close. Caught first so the number
// keys don't also play an emote.
addEventListener('keydown', (e) => {
  if (!chooser.open) return;
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target?.isContentEditable) return;
  const n = /^Digit([1-9])$/.exec(e.code)?.[1] || /^Numpad([1-9])$/.exec(e.code)?.[1];
  let used = true;
  if (n && chooserOpts()?.[n - 1]) runChoice(n - 1);
  else if (e.code === 'ArrowUp') highlightChoice(chooser.pick - 1);
  else if (e.code === 'ArrowDown') highlightChoice(chooser.pick + 1);
  else if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') { if (!e.repeat) runChoice(chooser.pick); }
  else if (e.code === 'Escape') closeChooser();
  else used = false;
  if (used) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
onLanguageChange(() => { chooser.sig = ''; });
// Space is also the karaoke tap and the key for a focused button, so only
// treat it as "act" when no game or sheet is taking keys.
const spaceBusy = () => { try { return [basketUi, ...Object.values(folkYard.uis), pochaUi, jobUi, karaokeUi, noraebang, runwayUi, photoUi, clawUi, dalgonaCart.ui, battingUi, bowlingUi, climbUi, aimUi, fightUi, galleryUi, hauntUi, dartsUi, duckUi, emblemUi, infoUi, saunaUi, gymUi, bookUi, academyUi, boardUi, loveLockUi, wishUi, templeLanterns.ui, squareTree, bukchonUi, orderUi, grillTable, fishingUi, marketUi, fishBait.ui, dishUpgrade.ui, farm.ui, seedShop.ui, resaleUi, usedFurnUi, potatoMarket, ramenUi, kimchiUi, japchaeUi, kimbapUi, tteokUi, bibimbapUi, kimchiSellUi, tarot.tarotUi, counterUi, bagUi, dexUi, recipes.ui, fishBookUi, farmLogUi, escapeBook, stampUi, museumUi, boardGames.panel, weeklyTitles.ui, screenGolf, fortune].some((g) => g?.open)
  || !$('map-panel').hidden || !$('settings-panel').hidden || !$('notes-panel').hidden || helpBook.open; } catch { return true; } };
addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target?.isContentEditable) return;
  if (e.code === 'Space' && !e.repeat && action && !spaceBusy()) {
    e.preventDefault(); // don't also click whatever button kept focus
    if (e.target instanceof HTMLButtonElement) e.target.blur();
    runAction();
  }
  // Enter opens the chat, like T and / (as in most games); E and Space act.
  if (e.code === 'Enter' && !e.repeat && !(e.target instanceof HTMLButtonElement) && !spaceBusy()
    && !document.querySelector('#hud .sheet:not([hidden])') && !$('chat-btn').hidden) { e.preventDefault(); $('chat-btn').click(); return; }
  if (e.code === 'KeyE' && !e.repeat) runAction(); // holding the key acts once
  if (e.code === 'KeyM' && !e.repeat) { if (!QUARTER || $('map-panel').hidden) $('map-btn').click(); else mapView.toggleSeoul(); } // (M again: all of Seoul, and back)
  // B for Bag: closes it if open; opens it only when no game or sheet is
  // taking keys and the bag button is on screen.
  if (e.code === 'KeyB' && !e.repeat) {
    if (bagUi.open) bagUi.hide();
    else if (!spaceBusy() && $('bag-btn').offsetParent) $('bag-btn').click();
  }
  if (e.code === 'Escape') {
    if (!$('route-panel').hidden) $('route-panel').hidden = true;
    else if (!$('map-panel').hidden) mapView.hide();
    else if (!$('settings-panel').hidden) $('settings-panel').hidden = true;
    else if (!$('notes-panel').hidden) $('notes-panel').hidden = true;
    else if (helpBook.open) helpBook.close();
    else if (fortune.open) fortune.close();
    else if (loveLockUi.open) loveLockUi.close();
    else if (wishUi.open) wishUi.close();
    else if (templeLanterns.ui.open) templeLanterns.ui.close();
    else if (squareTree?.open) squareTree.close();
    else if (fishBait.ui.open) fishBait.ui.close();
    else if (farm.ui.open) farm.ui.close();
    else if (seedShop.ui.open) seedShop.ui.close();
    else if (dishUpgrade.ui.open) dishUpgrade.ui.close();
    else if (emoteWheel.wheelOpen) closeWheel();
    else if (!$('product-panel').hidden) shop.closeProduct();
  }
});

let currentZone = null;
function updateZoneLine(z) {
  const el = $('zone-line');
  if (!z) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = '';
  const b = document.createElement('b');
  b.textContent = z.id;
  b.style.background = z.color;
  el.append(b, document.createTextNode(localName(z.name, getLanguage())));
}
onLanguageChange(() => updateZoneLine(currentZone));


// Home decorating: place, move and remove furniture. (game/decor.js)
const decorGame = createDecor({
  get interior() { return interior; },
  get activeCollision() { return activeCollision; }, set activeCollision(v) { activeCollision = v; },
  get action() { return action; }, set action(v) { action = v; }, get me() { return me; }, get seated() { return seated; }, $, STALE, camera,
  inventory, shop, PLAYER_R, get fishBag() { return fishBag; }, // (fish tanks: core/fish-tank.js)
  photos, // (ride photos in frames: core/ride-photos.js)
  framed, photoBase, // (album photos in frames: core/photo-frames.js)
  bag, describeEntry, get held() { return held; }, setHeld: (h) => setHeld(h), get sfx() { return sfx; }, // (the fridge: game/appliances.js)
  onDecorating: (on) => { cam.dist = on ? ROOM_FAR : everydayDist(); }, // (furniture is placed from further back)
  onLayout: () => homeVisitsLoaded?.layoutChanged(), // (visitors see the change)
  onVisit: (v) => homeVisitsLoaded?.visitChanged(v),
  onTvVisit: (at) => homeVisitsLoaded?.tvVisit(at), // (visitors see the TV installer)
  onHomePets: (pets) => petBond().then((b) => b.greet(pets), () => {}), // (home again: a close pet says so, game/pet-bond.js)
  onTableEat: (it, i, name) => homeVisitsLoaded?.eat(it, i, name), playEat: () => { me.play('clap'); sfx.pop?.(); }, // (a visitor eats from the host's table: game/table-food.js)
  onTvFlip: (it) => homeVisitsLoaded?.tvFlip(it), // (a visitor switches the host's TV)
  cloud, get wallet() { return wallet; }, refreshWallet: () => refreshWallet(),
  openStocks: (guest) => invest.openPc(guest), // (the home computer)
  openCloset: () => { bagUi.hide(); styleUi.show(); }, // (a wardrobe at home: 🪞 Style)
  reenterHome: () => { const f = interior?.front; if (f) { leaveStore(); enterStore({ ...f, homeSized: false }); } }, // (a bigger home: game/home-grow.js)
});
const { labelDecor, openHome, closeHome, nearestPiece, putDown, closePiece, openPiece, updateCarry } = decorGame;
// Hugging a body pillow on a bed at home. (game/body-pillow.js)
const bodyPillow = createBodyPillow({ decor: () => (interior?.store?.category === 'home' ? decorGame.decor : null), get seated() { return seated; }, get others() { return others; } });
// Christmas carols: the street's music in the season, and carol records on a record player at home. (game/carol-music.js)
const carolMusic = createCarolMusic({
  music, inventory, ITEMS, t, localName, getLanguage, get sfx() { return sfx; },
  decor: () => decorGame.decor, inHome: () => interior?.store?.category === 'home', saveDecor: () => decorGame.saveDecor(),
  toast: (m, ms) => shop.toast(m, ms), stale: () => { action = STALE; },
  musicOn: () => music.setOn(true).then(() => { applyMusicBtn(); try { localStorage.setItem(MUSIC_KEY, '1'); } catch { /* ignore */ } }),
});
// Getting closer to my pets, and the tricks they learn. (game/pet-bond.js)
let petBondLoaded = null, petBondLoading = null;
const petBond = () => (petBondLoading ||= import('./game/pet-bond.js').then((m) => { petBondLoaded = m.createPetBond({
  cloud, shop, t, petName, kindOf: (id) => ITEMS[id]?.pet?.kind, get me() { return me; }, get pets() { return interior?.pets; },
  sendTrick: (id, name, who) => homeVisitsLoaded?.trick(id, name, who), refresh: () => { action = STALE; },
  myName: () => nickname, here: () => [...others.players].map(([id, o]) => ({ id, name: o.name })).filter((o) => o.name), friends: () => (chat?.friends?.().friends || []).map((f) => f.name).filter(Boolean),
}); petBondLoaded.load(); return petBondLoaded; }).catch((e) => { petBondLoading = null; throw e; }));
// Visiting other players' homes, and opening mine to them. (game/home-visits.js)
let homeVisitsLoaded = null, homeVisitsLoading = null;
function homeVisits() {
  return (homeVisitsLoading ||= import('./game/home-visits.js').then((m) => (homeVisitsLoaded = m.createHomeVisits({
    $, t, shop, cloud, decor: decorGame, myId, myName: () => nickname, joinRoom, goSolo, enterStore, leaveStore, claimChatId, photos,
    get roomId() { return roomId; }, get others() { return others; }, get net() { return net; },
  }))).catch((e) => { homeVisitsLoading = null; throw e; }));
}

// Coins and the rewarded-ad slot. The balance is kept on the server once
// supabase/015_wallet.sql is set up (see core/wallet.js).
const wallet = new Wallet(config.rewardedAd);
wallet.onSpend((paid, n) => { if (n > 0) soundFiles.play(paid ? 'pay' : 'short', paid ? 0.3 : 0.25); });
const walletReady = wallet.connect(cloud);
// Budget-book note for coins earned or spent without one: the shop you are in.
wallet.context = () => (interior?.store?.name ? { at: interior.store.name } : null);
// "Pay ₩…?" before every payment (game/spend-ask.js).
createSpendAsk({ wallet, shop });
// Anonymous session reports for the operator's retention numbers
// (core/sessions.js, supabase/011_play_sessions.sql): once a minute while
// the tab is visible. Not in test rooms or while another tab owns the game.
playCounts.coins(wallet.coins);
wallet.onChange((c) => playCounts.coins(c));
if (!testRoom) {
  const device = deviceClass({ touch: input.isTouch, width: screen.width, height: screen.height });
  const src = firstSrc(location.search);
  startSessionReports({
    get: () => (tabParked || !me?.root ? null : { region: regionId, device, src }),
    // Plus how far along the first path the player is (-1: never on it)
    // and the language setting, read fresh at each report.
    send: (r) => cloud.reportSession({ ...r, counts: { ...r.counts, starter: quests.starterStep ?? -1, lang: getLanguage() } }),
    counts: playCounts,
    fps: createFpsMeter(),
    tick: (sec) => {
      try {
        if (!me?.root) return;
        const mine = me.root.position;
        const near = someoneNear(mine, [...others.players.values()].map((p) => p.ch?.root?.position).filter(Boolean));
        if (near) playCounts.near(sec);
      } catch { /* still starting up */ }
    },
  });
}
// Ordering practice at restaurants (food can't be eaten; you practise ordering).
const orderUi = lazyPanel(() => import('./ui/order-ui.js').then(({ OrderUI }) => new OrderUI({
  root: $('order-panel'),
  wallet,
  onSay: (line) => clerk && say(clerk, $('labels'), line),
  onStamp: (n, total, coins) => { if (coins) shop.toast(t('order.stampToast', { n, total, coins })); },
})));
// Samgyeopsal grilled at Dwaejimaru's tables, seen by everyone in the room
// (game/grill-table.js): downloaded the first time you sit at one, or see
// someone grilling.
const grillTable = lazyPanel(() => import('./game/grill-table.js').then(({ createGrillTable }) => createGrillTable({
  get interior() { return mode === 'store' ? interior : null; }, get seated() { return seated; },
  get me() { return me; }, get others() { return others; }, get camera() { return camera; }, get canvas() { return canvas; },
  get wallet() { return wallet; }, get sfx() { return sfx; }, t,
  say: (line) => clerk && say(clerk, $('labels'), line), toast: (text) => shop.toast(text),
  openMenu: () => openMenu(), menuLabel: () => '📖 ' + L(DINE_TEXT.menu),
  onMedal: (medal, coins) => { if (coins) shop.toast(t('grill.medalToast', { coins })); missionEvent('cook'); togetherBonus('cook', !!medal); },
  resend: () => { lastSent = null; sendTimer = 0; },
})), { tick: () => {}, state: () => {}, camera: () => {}, leftRoom: () => {}, stop: () => {}, action: () => null, grilling: false });
// Han River park: fishing at the pier and the railing, ramen at the kiosk.
// The catch goes in a bag (mk.fish) and is sold at the fish market.
// Fish book (mk.fishdex): every catch, kept even after selling.
// A one-time fresh start for everyone (FISH_BOOK_RESET): book, pity and bag
// cleared, the bag paid back at its selling price.
const fishRefund = resetFishBookOnce();
if (fishRefund?.coins) wallet.add(fishRefund.coins, undefined, { r: 'fish', once: 'fish-reset-1' });
if (fishRefund?.had) setTimeout(() => shop.toast(t('fish.resetRefund', { coins: fishRefund.coins })), 4000);
const fishBag = new FishBag();
const fishDex = new FishDex(globalThis.localStorage, fishBag);
const fishBookUi = lazyPanel(() => fishPanels().then(({ FishBookUI }) => new FishBookUI({ root: $('fishbook-panel'), dex: fishDex })));
function refreshFishBookBtn() { $('fishbook-btn').querySelector('span').textContent = `${t('fish.book')} · ${fishDex.kinds}/${FISH.length} · 🐟 ${fishDex.total}`; }
$('fishbook-btn').onclick = () => { $('notes-panel').hidden = true; fishBookUi.show(); };
refreshFishBookBtn();
onLanguageChange(refreshFishBookBtn);
// The cast, bobber, bite and reel in 3D (core/fishing-rig.js, from the first rod taken out).
const FISH_PHASES = new Set(['idle', 'cast', 'bite', 'reel', 'land', 'trash', 'escape', 'retrieve', 'off']);
// The water's height, and in Rovaniemi the hole in the ice you stand at.
const fishWater = {
  waterY: () => (interior?.arctic ? 0.04 : hanPark()?.river?.position.y ?? -0.25),
  spot: (p) => interior?.arctic?.holes.find((h) => Math.hypot(p.x - h.x, p.z - h.z) < 2.2) || null,
};
const peerRigs = new Map(); // other anglers' rigs, by player id
const peerFish = (fid) => fishById(fid) || (interior?.arctic && arctic.fishById(fid)); // (Rovaniemi's too)
function onPeerFishing(id, msg) {
  const [ph, fid] = msg.split(':');
  const p = others.players.get(id);
  if (!FISH_PHASES.has(ph) || !p || p.hidden) return;
  let rig = peerRigs.get(id);
  if (!rig) { rig = createFishingRig({ remote: true, ...fishWater }); peerRigs.set(id, rig); }
  const f = fid ? peerFish(fid) : null;
  rig.phase(ph, f || (ph === 'land' ? { rarity: 1 } : undefined));
  if (ph === 'cast') p.ch.play('cast');
  else if (ph === 'land' || ph === 'trash') p.ch.play('catch');
}
function onPeerTrophy(id, fid) {
  const f = peerFish(fid), p = others.players.get(id);
  if (!f || f.rarity < TROPHY_RARITY || !p || p.hidden || safety.isBlocked(id, others.nameOf(id))) return;
  // Show time (the Ttukseom drone show or the Yeouido fireworks, not the
  // fountain show): your catch shows only on your own screen, so others'
  // trophies don't show here, wherever you are (Yozi).
  if (droneShowAt()?.on || fireworksAt()?.on) return;
  showBubbleEl(p, $('labels'), trophy(f, others.nameOf(id) || '?'), showMs(f), 'trophy tier-' + f.rarity);
}
function updatePeerRigs(dt) {
  for (const [id, rig] of peerRigs) {
    const p = others.players.get(id);
    if (!p) { rig.dispose(); peerRigs.delete(id); continue; }
    rig.update(dt, p.ch);
  }
}
let legendOn = false, legendTug = 0;
const fishRig = createFishingRig({ sfx, ...fishWater });
// The rod, the motion and the noise of fishing, here and at Rovaniemi's holes (game/arctic-fishing.js).
const fishShow = {
  onRod: (on) => { rodOut = on; me.setHeld(heldKind()); lastSent = null; },
  onPhase: (ph, data) => {
    fishRig.phase(ph, data);
    // Others nearby see the cast, the bite, the reel and the catch too.
    if (FISH_PHASES.has(ph)) net.sendEmote('fishph:' + ph + (data?.id && !data.trash ? ':' + data.id : ''));
    if (ph === 'cast') me.play('cast');
    else if (ph === 'land' || ph === 'trash') me.play('catch');
    else if (ph === 'bite') buzz(60);
    // Huge bites (★4 or a legend): a long rumble on the bite and a tug while
    // you reel; only a landed legend gets the fanfare.
    const legend = data?.rarity === 5, huge = data && !data.trash && !data.mystery && data.rarity >= 4;
    if (ph === 'bite' && huge) { legendOn = true; buzz([250, 80, 250, 80, 500]); shake([$('scene'), document.querySelector('.fish-panel:not([hidden])')]); }
    if (ph === 'reel' && legendOn) { clearInterval(legendTug); legendTug = setInterval(() => { buzz(40); shake([$('scene')], false); }, 900); }
    if (ph !== 'reel' && ph !== 'tap' && ph !== 'progress' && ph !== 'bite') { clearInterval(legendTug); legendOn = false; }
    if (ph === 'land' && legend) { buzz([120, 60, 120, 60, 120, 60, 700]); shake([$('scene'), document.querySelector('.fish-panel:not([hidden])')]); }
  },
  onEscape: () => showBubble(myLabel, $('labels'), '💨'),
  // The stamp slamming down on a first catch: a deep double thud.
  onStamp: () => { sfx.tock(1, 260); setTimeout(() => sfx.tock(0.7, 180), 70); buzz(40); },
};
// A catch over my head: the fish and its stars; ★3–★5 a trophy, for everyone
// nearby. I always see my own; during show time others don't (onPeerTrophy, Yozi).
function showCatch(f) {
  sfx.pop?.();
  showBubbleEl(myLabel, $('labels'), catchBubble(f), showMs(f));
  if (f.rarity < 3) return;
  me.play('cheer'); // a rare one!
  if (f.rarity < TROPHY_RARITY) return;
  showBubbleEl(myLabel, $('labels'), trophy(f, nickname), showMs(f), 'trophy tier-' + f.rarity);
  net.sendEmote('bigfish:' + f.id);
  sfx.reveal(true);
}
const fishingUi = lazyPanel(() => fishPanels().then(({ FishingUI }) => new FishingUI({
  root: $('fish-panel'),
  bag: fishBag,
  dex: fishDex,
  stats: new FishStats(), // mk.fishstats: casts, misses and escapes, for balancing
  pity: new FishPity(), // mk.fishpity: bites toward each park's first legend
  bait: fishBait.fishing, // the bait on the hook: one a bite (game/fish-bait.js)
  contest: () => fishContest.acts(me.root.position), // a fishing contest with a friend nearby (game/fish-contest.js)
  noAuto: () => fishContest.noAuto,
  ...fishShow,
  onCatch: (f) => {
    playCounts.fish();
    refreshFishBookBtn();
    showCatch(f);
    const cm = fishingUi.state === 'auto' ? null : fishContest.caught(f); // (a contest counts fish caught by hand)
    if (cm != null) shop.toast(t('fc.caught', { fish: getLanguage() === 'ko' ? f.ko : localName(f.name, getLanguage()), cm }));
    missionEvent('fish', f.id);
    missionEvent('catch', f.id, { park: (hanPark() || interior)?.store?.id || null, star: f.rarity, night: isNightNow(), wet: WET.has(weather.kind) }); // (Seoul Outing: "ten at Ttukseom", "a two-star one", "at night")
    weeklyTitles.landed(f.rarity, fishingUi.state === 'auto'); // 취미는 낚시 · 낚시꾼 (game/weekly-titles.js)
  },
  park: () => (hanPark() || interior)?.store?.id || null, // which ★3+ kinds bite here (PARK_FISH in core/fishing.js)
  rod: () => rodSkins.equipped,
  lucky: () => { const p = me.root.position; return hanPark()?.fishing?.find((f) => f.boost && Math.hypot(p.x - f.x, p.z - f.z) < 1.8)?.boost || false; }, // (the spot's boost: LUCKY_BOOST, DOUBLE_BOOST)
  onClose: () => { if (fishCam && (mode === 'store' || hanPark()?.street)) Object.assign(cam, fishCam); fishCam = null; },
})), { state: 'idle' });
// A three-minute fishing contest with a friend in the same Han River park (game/fish-contest.js).
const fishContest = createFishContest({
  myId, myName: () => nickname, others: () => others, send: (m) => net.sendEmote(m), isFriend: (name) => chat?.friendStatus?.(name) === 'friend',
  blocked: (id, name) => safety.isBlocked(id, name), park: () => hanPark(), toast: (m) => shop.toast(m), sfx, chip: $('contest-chip'),
  cheer: () => me.play('cheer'), bubble: (text) => showBubble(myLabel, $('labels'), text), peerBubble: (id, text) => others.chat(id, text, 4000),
  refreshFishing: () => {
    if (!fishingUi.open) { action = null; return; }
    if (fishingUi.state === 'auto' && fishContest.noAuto) { fishingUi.onPhase?.('retrieve'); fishingUi.renderIdle(); }
    else if (fishingUi.state === 'idle') fishingUi.renderIdle();
  },
});
// Second-hand shops: sell clothes I bought back (core/resale.js), paid by
// the server wallet from its own ledger. Clothes bought before receipts
// existed are found once in the budget book.
// Maeum Knot Studio's old knot charms in the bag become bracelets you wear (game/knot-bracelets.js).
braceletsFromCharms({ bag, inventory, receipts, log: wallet.log, price: CRAFT.knot.price });
receipts.scanOnce(wallet.log, inventory.list(), ITEMS, (note) => note?.at?.en === GIFT_TEXT.ledger.en);
// Below it, the second-hand rack: what players sold to the shops, at 40% (game/used-rack.js).
const usedRack = createUsedRack({ wallet, inventory, receipts, items: ITEMS, shop, sfx, refreshWallet, newOpId,
  refreshItems: () => { if (!$('bag-panel').hidden) refreshItems(); }, get interior() { return interior; } });
// Potato Market (감자마켓) by Dongmyo: players' mats of clothes to buy from,
// or spread your own (game/potato-market.js, loaded when near).
// Take off clothes that leave the closet (trousers: back to the plain jeans).
const takeOffItem = (id) => {
  const it = ITEMS[id];
  if (!it || !isWorn(it, myLook)) return;
  myLook = { ...myLook, ...(it.off || (it.wear.pants ? { pants: DEFAULT_LOOK.pants, skirt: null } : {})) };
  saveLook(myLook);
  setLook(myLook);
};
// The lantern parade, Cheonggyecheon to Jogyesa (game/lantern-parade-near.js).
const lanternParade = createLanternParadeNear({ scene, stream: streams.find((st) => st.id === 'cheonggyecheon'), off: palaceAt, darkness: () => darkness() });
const potatoMarket = createPotatoMarketNear({ spot: map.landmarks.find((l) => l.type === 'potatomarket'), ready: walletReady,
  stalls: map.landmarks.filter((l) => l.type === 'fleastall'),
  scene, wallet, inventory, receipts, items: ITEMS, shop, sfx, refreshWallet, newOpId, resync: () => wallet.connect(cloud),
  refreshItems: () => { if (!$('bag-panel').hidden) refreshItems(); },
  takeOff: takeOffItem });
// Seoul Forest's tandem bike rental (game/tandem-rental-near.js).
const tandemRent = createTandemRentalNear({ booth: () => (mode === 'store' && interior?.forest?.booth) || null, ready: walletReady, wallet, refreshWallet, sfx, chip: $('tandem-chip'), toast: (m) => shop.toast(m),
  riding: () => riding, setRiding, passengers: () => passengers.size, driverKind: () => (riding === 3 ? others.kindOf(tandemDriver) : 0) });
// Ttukseom's outdoor climbing wall, to look at for now (game/climb-wall-near.js).
const climbWall = createClimbWallNear({ spot: map.landmarks.find((l) => l.type === 'climbwall'), scene, collision, mode: () => mode, toast: (m) => shop.toast(m) });
// Modu Archery Range at the foot of Inwangsan: a round of 국궁 (game/archery-near.js).
const archery = createArcheryNear({ spot: map.landmarks.find((l) => l.type === 'archery'), scene, collision, camera, wallet, get me() { return me; }, get sfx() { return sfx; },
  cloud: () => wallet.client || null, mode: () => mode, toast: (m) => shop.toast(m),
  send: (m) => net.sendEmote(m), makeNpc: (name, look) => makeNpc($('labels'), name, look) });
// Modu Archery Field in Ttukseom Han River Park: Olympic-style archery (game/recurve-near.js).
const recurve = createRecurveNear({ spot: map.landmarks.find((l) => l.type === 'recurve'), scene, collision, camera, wallet, get me() { return me; }, get sfx() { return sfx; },
  cloud: () => wallet.client || null, mode: () => mode, toast: (m) => shop.toast(m), myId: () => myId, myName: () => nickname,
  peopleNear: (x, z, r) => [...others.players.keys()].map((id) => ({ id, name: others.nameOf(id), at: others.positionOf(id) }))
    .filter((q) => q.name && q.at && Math.hypot(q.at.x - x, q.at.z - z) < r && !safety.isBlocked(q.id, q.name)),
  send: (m) => net.sendEmote(m), makeNpc: (name, look) => makeNpc($('labels'), name, look) });
// The weekend farm at Yongsan Family Park (game/farm-near.js).
// The farmer's journal in the notebook: a stamp for each crop you harvested.
const farmJournal = new FarmJournal();
const FARM_KINDS = 12; // (core/farm.js CROPS; a test keeps them the same)
const farmLogUi = lazyPanel(() => import('./ui/farm-journal-ui.js').then(({ FarmJournalUI }) => new FarmJournalUI({ root: $('farmlog-panel'), journal: farmJournal, cloud, wallet })));
function refreshFarmLogBtn() { $('farmlog-btn').querySelector('span').textContent = `${t('farm.log')} · ${farmJournal.kinds}/${FARM_KINDS}`; }
$('farmlog-btn').onclick = () => { $('notes-panel').hidden = true; farmLogUi.show(); };
const escapeBook = lazyPanel(() => import('./game/escape-book.js').then(({ createEscapeBook }) => createEscapeBook({ cloud, after: $('farmlog-panel') }))); // the escape rooms' page (hidden until they are open to me)
$('escbook-btn').onclick = () => { $('notes-panel').hidden = true; escapeBook.show(); };
$('passport-btn').onclick = () => { $('notes-panel').hidden = true; arctic.showPassport(); };
refreshFarmLogBtn();
onLanguageChange(refreshFarmLogBtn);
const farm = createFarmNear({ journal: farmJournal, onJournal: () => refreshFarmLogBtn(), spot: map.landmarks.find((l) => l.type === 'farm'), scene, collision, root: $('farm-panel'), cloud, wallet, refreshWallet, toast: (m) => shop.toast(m),
  get sfx() { return sfx; }, get me() { return me; }, hand: (k) => me.setHeld(k || heldKind()), mode: () => mode, makeNpc: (name, look) => makeNpc($('labels'), name, look), say: (o, phrase) => say(o, $('labels'), phrase) });
// The seed shop by Heunginjimun (game/seed-shop-near.js): the farm's seeds.
const seedShop = createSeedShopNear({ spot: map.landmarks.find((l) => l.type === 'seedshop'), scene, collision, root: $('seed-panel'), cloud, wallet, refreshWallet, toast: (m) => shop.toast(m),
  get sfx() { return sfx; }, mode: () => mode, makeNpc: (name, look) => makeNpc($('labels'), name, look), say: (o, phrase) => say(o, $('labels'), phrase) });
// Gift receipts: binds still waiting (I gave clothes), receipts for clothes
// given to me.
const giftSync = walletReady.then(() => {
  giftReceipts.run().catch(() => {});
  return giftReceipts.sync(inventory, receipts, ITEMS).catch(() => {});
});
// Clothes bought before the server kept purchases: twice their price back,
// once. Then clothes I had get a receipt at their shop price, and ones the
// old one-time sweep or that refund took out come back, the money kept
// (game/old-clothes.js runItemGrants, Yozi 2026-11-11). Accounts from before
// then get travel money once.
giftSync.then(() => { // (after it: a gift's receipt is in first)
  let grants, old, bonus, head;
  try { grants = wallet.server && !localStorage.getItem('mk.itemGrants'); old = wallet.server && !localStorage.getItem('mk.oldClothes'); bonus = wallet.server && !localStorage.getItem('mk.updateBonus'); head = wallet.server && !localStorage.getItem('mk.headRefund'); } catch { return; }
  if (!grants && !old && !bonus && !head) return;
  const g = { wallet, inventory, receipts, items: ITEMS, toast: (m) => shop.toast(m), takeOff: takeOffItem, refreshWallet,
    refreshItems: () => { if (!$('bag-panel').hidden) refreshItems(); } };
  import('./game/old-clothes.js').then(async (m) => {
    if (old) await m.runOldClothes(g).catch(() => {});
    if (grants) await m.runItemGrants(g).catch(() => {}); // (after it: refunded clothes come back too, 039)
    if (bonus) setTimeout(() => m.runUpdateBonus(g).catch(() => {}), 4000); // (after the toasts above)
    if (head) setTimeout(() => m.runHeadRefund(g).catch(() => {}), 8000); // the clinics' face size, paid back (040)
  }).catch(() => {});
});
// Personal notices: a popup for me alone, once (game/player-notices.js, 049).
walletReady.then(() => setTimeout(() => {
  if (wallet.server) import('./game/player-notices.js').then((m) => m.runPlayerNotices({ wallet, refreshWallet, t, lang: getLanguage })).catch(() => {});
}, 6000));
// The traveler level chip next to the money (game/player-level.js, 150).
walletReady.then(() => {
  if (!wallet.server) return;
  import('./game/player-level.js').then((m) => {
    const lvl = m.createPlayerLevel({ wallet, t, toast: (s) => shop.toast(s), before: $('coin-btn'), name: () => nickname, isOp: () => onlineOp,
      onMark: (mk) => { if (mk !== myMark) { myMark = mk; styleMyTag(currentLook); } },
      onLevel: (lv) => import('./game/level-prize.js').then((p) => p.offerLevelPrizes({ wallet, bag, inventory, items: ITEMS, t, toast: (s) => shop.toast(s), lv, calm: () => mode === 'street' && !seated && !riding && !document.querySelector('.level-back, .overlay:not([hidden])'),
        timed: (id, left) => timedWear.bought(id, left), wear: (id) => { const w = ITEMS[id].wear; if (w && Object.keys(w).every((k) => !myLook[k])) outfitAction(id, true); } })).catch(() => {}) });
    setXpPlay(wallet.client, (xp) => lvl.gained(xp)); // (games with no server record: core/xp-play.js)
  }).catch(() => {});
});
const resaleUi = lazyPanel(() => import('./ui/resale-ui.js').then(({ ResaleUI }) => new ResaleUI({
  root: $('resale-panel'),
  pct: () => wallet.resellPct,
  list: () => sellable(inventory.list(), ITEMS, receipts, wallet.resellPct),
  wearing: (id) => isWorn(ITEMS[id], myLook),
  onSell: (r) => sellClothes(r),
  rack: () => usedRack.view(),
  onOpen: () => usedRack.refresh(),
  onBuy: (r) => usedRack.buy(r),
  ask: (q) => (wallet.askYes ? wallet.askYes(q) : Promise.resolve(confirm(q))),
})));
// Hwanghak Used Furniture by Dongmyo: sell home pieces I don't use, buy others' (game/used-furniture.js).
const usedFurnUi = lazyPanel(() => import('./game/used-furniture.js').then((m) => m.createUsedFurnitureUi({
  root: $('resale-panel'), wallet, inventory, receipts, items: ITEMS, stores: () => storeData, shop, sfx, refreshWallet, newOpId, labelDecor,
  refreshItems: () => { if (!$('bag-panel').hidden) refreshItems(); }, say: (o, phrase) => say(o, $('labels'), phrase),
  ask: (q) => (wallet.askYes ? wallet.askYes(q) : Promise.resolve(confirm(q))), get interior() { return interior; }, get clerk() { return clerk; },
})));
let selling = false; // one sale at a time
async function sellClothes({ id }) {
  const it = ITEMS[id], rc = receipts.get(id);
  if (!it || !rc || !inventory.has(id) || selling) return;
  selling = true;
  try { return await sellNow(id, it, rc); } finally { selling = false; }
}
async function sellNow(id, it, rc) {
  const coins = resaleCoins(rc.paid, wallet.resellPct);
  const name = L(it.name);
  const note = { name: it.name, at: interior?.store.name };
  // A fixed id per purchase: asking again (a retry, a second tap) never pays twice.
  const op = await opIdFor('resell:' + id + ':' + (rc.op || rc.bn || '') + ':' + rc.paid).catch(() => newOpId());
  const res = await wallet.resell({ id: op, n: coins, ref: rc.op, bn: rc.bn, paid: rc.paid, note });
  if (!res.ok) {
    if (res.why === 'noref') { receipts.forget(id); return fmt(L(roomKit().RESALE_TEXT.noref), { name }); }
    return L(res.why === 'closed' ? roomKit().RESALE_TEXT.closed : roomKit().RESALE_TEXT.offline);
  }
  // Paid (or sold before): only now does it leave the closet.
  if (isWorn(it, myLook)) { // take it off first (trousers: back to the plain jeans)
    myLook = { ...myLook, ...(it.off || (it.wear.pants ? { pants: DEFAULT_LOOK.pants, skirt: null } : {})) };
    saveLook(myLook);
    setLook(myLook);
  }
  inventory.remove(id);
  receipts.forget(id);
  if (res.n > 0) usedRack.sold(op, id); // on the rack for others
  refreshWallet();
  sfx.pop?.();
  const msg = fmt(L(roomKit().RESALE_TEXT.sold), { n: res.n });
  shop.toast(msg);
  clerk && say(clerk, $('labels'), ['감사합니다!', 'gamsahamnida!', L(roomKit().RESALE_TEXT.thanks)]);
  if (!$('bag-panel').hidden) refreshItems();
  return msg;
}
const marketUi = lazyPanel(() => fishPanels().then(({ FishMarketUI }) => new FishMarketUI({
  root: $('market-panel'),
  bag: fishBag,
  wallet,
  rods: rodSkins,
  // A new rod skin: show it in hand right away if fishing, and tell the world.
  onRodSkin: (id, bought) => {
    if (bought) { shop.toast(t('fish.rodBought', { name: localName(rodSkin(id).name) })); sfx.reveal?.(true); }
    if (rodOut) { me.setHeld(heldKind()); lastSent = null; }
  },
  onShort: (s) => shop.toast(t('fish.rodShort', { name: localName(s.name) })),
  onSold: (coins) => {
    if (!coins) return;
    missionEvent('sell');
    shop.toast(t('fish.sold', { coins }));
    if (hanPark()?.fishBuy) return; // the park's stand has no clerk (DAILY MART's is across the lawn)
    clerk && say(clerk, $('labels'), ['싱싱하네요! 잘 팔았어요!', 'singsinghaneyo! jal parasseoyo!', t('fish.fresh')]);
  },
})));
// The ramen machine takes a ramyeon pack (and an egg) from the bag, bought
// at DAILY MART; the bowl is carried to a parasol table to eat.
const ramenUi = lazyPanel(() => import('./ui/ramen-ui.js').then(({ RamenUI }) => new RamenUI({
  root: $('ramen-panel'),
  bag,
  hand: { get held() { return held; }, take: () => setHeld(null) }, // a ramyeon pack or an egg in the hand counts too
  onSay: (line) => { const c = parkClerk(); if (c) say(c, $('labels'), line); },
  beforeCook: () => held?.g === 'ramyeon' || handReady(), // (a pack in the hand goes in the pot: the hand is free)
  onCooked: ({ egg }) => {
    holdNew({ kind: 'food', sips: FOOD_BITES, name: localName(egg ? RAMEN_BOWL.egg : RAMEN_BOWL.plain, 'en'), ramen: true });
    me.play('cheer');
    missionEvent('cook');
    togetherBonus('cook');
  },
})));
const RAMEN_BOWL = {
  plain: { en: 'Han River ramen', ko: '한강 라면' },
  egg: { en: 'Han River ramen with egg', ko: '계란 한강 라면' },
};
// DAILY MART's ramyeon and eggs go in the bag (for the ramen machine).
// The park's DAILY MART counter: near the kiosk clerk, the counter menu with
// the kiosk's goods (the products on the counter can still be looked at).
// (a park laid on the street has its own clerk: game/han-parks.js)
const parkClerk = () => clerk || hanPark()?.clerkNpc || null;
const martStore = () => { const st = hanPark().store; return { ...st, name: st.kiosk.name, products: st.products.filter((q) => q.kiosk) }; };
const martCounter = (p) => { const c = parkClerk(); return !!(hanPark()?.store.kiosk && c && Math.hypot(p.x - c.ch.root.position.x, p.z - c.ch.root.position.z) < 3); };
// Han River park: its kiosk's counter (ramyeon and eggs for the ramen machine).
const martAct = () => ({ key: 'mart', label: '🏪 ' + fmt(L(MART_TEXT.buy), { name: localName(hanPark().store.kiosk.name, getLanguage()) }), run: () => { parkClerk()?.ch.wave(); counterUi.show(martStore()); } });
let shopToastText = '';
function buyIngredient(product, coins) {
  const fail = (msg) => { shopToastText = msg; shop.toast(msg); return false; };
  if (product.ingredient === 'mat' && hasMat(bag, held)) return fail(L(MAT_TEXT.have)); // one is enough
  if (product.ingredient === 'frisbee' && hasFrisbee(bag, held)) return fail(L(FRISBEE_TEXT.have));
  if (bag.full) return fail(fmt(L(BAG_TEXT.full), { cap: bag.cap }));
  if (!wallet.spend(coins, { name: product.name, at: (interior || hanPark())?.store.name })) return fail(fmt(L(DINE_TEXT.poor), { n: coins }));
  refreshWallet();
  bag.add({ kind: 'gift', sips: 1, name: localName(product.name, 'en'), icon: product.icon || SHOP_ICON[product.model] || '🛍️', g: product.ingredient, ...(product.ingredient === 'frisbee' ? { q: newFrisbee().q } : {}) }); // (a frisbee comes in a random colour)
  const who = parkClerk();
  who && say(who, $('labels'), ['감사합니다!', 'gamsahamnida!', t('coffee.enjoy')]);
  shopToastText = fmt(L(INGREDIENT_TEXT.got), { name: localName(product.name, getLanguage()) });
  shop.toast(shopToastText);
  return true;
}

// Cooking classes (kimchi, japchae, kimbap, tteok, bibimbap), the market's kimchi stall and the museums. (game/cooking-classes.js)
// The recipe book (요리비법서): a page for every dish the classes teach (game/recipe-book.js).
const recipes = createRecipeBook({ $, bag, shop });
const cookingClasses = createCookingClasses({
  get clerk() { return clerk; }, get me() { return me; }, get held() { return held; }, $, bag, missionEvent,
  setHeld, shop, togetherBonus, wallet, onCooked: (e) => { recipes.cooked(e); dishUpgrade.cooked(e); }, // (the recipe book; a seasoning for the kind, once a day)
});
const { museumUi, kimchiUi, japchaeUi, kimbapUi, tteokUi, bibimbapUi, kimchiSellUi } = cookingClasses;

// Minigames (ui/*-ui.js): the tteokbokki stall and its delivery run, the
// noraebang, the photo booth, the claw machines and the duck boats.
const pochaUi = new PochaUI({
  root: $('pocha-panel'),
  wallet,
  onSay: (line) => clerk && say(clerk, $('labels'), line),
  onDeliver: () => startDelivery(),
  onMedal: () => missionEvent('cook'), // practice only: no coins, no together bonus
});
// Part-time jobs (core/jobs.js) and the job you picked (game/career.js):
// no daily limit, the server times and pays each shift.
const career = createCareer({ cloud, wallet });
const jobUi = lazyPanel(() => import('./ui/job-ui.js').then(({ JobUI }) => new JobUI({
  root: $('job-panel'),
  career,
  sfx,
  onSay: (line) => clerk && say(clerk, $('labels'), line),
  onPaid: (coins) => { refreshWallet(); if (coins) { shop.toast(fmt(L(JOB_TEXT.paid), { n: coins })); me.play('cheer'); } missionEvent('job'); }, // (a shift counts for the "work shifts" mission)
})));
function openJob(job) {
  if (job === 'delivery') startDelivery();
  else jobUi.show(job, interior.store);
}
const karaokeUi = lazyPanel(() => import('./ui/karaoke-ui.js').then(({ KaraokeUI }) => new KaraokeUI({
  root: $('karaoke-panel'),
  wallet,
  onStart: () => { karaokeMusic = music.on; if (music.on) { music.setOn(false); applyMusicBtn(); } },
  onEnd: () => { if (karaokeMusic && !music.on) { music.setOn(true); applyMusicBtn(); } karaokeMusic = false; },
  onScore: (n) => { net.sendEmote(karaokeMsg(n)); missionEvent('sing', null, { score: n }); },
  onMedal: (medal, coins) => { if (coins) shop.toast(t('grill.medalToast', { coins })); me.play(medal ? 'cheer' : 'wave'); },
})));
let karaokeMusic = false;
// Star Coin Noraebang: singing with a microphone. (game/noraebang.js)
const noraebang = lazyPanel(() => import('./game/noraebang.js').then(({ createNoraebang }) => createNoraebang({
  room: () => interior, me, others: () => others.players.values(), lowSpec, noMic: () => karaokeUi.show(),
  onStart: () => { karaokeMusic = music.on; if (music.on) { music.setOn(false); applyMusicBtn(); } },
  onEnd: () => { if (karaokeMusic && !music.on) { music.setOn(true); applyMusicBtn(); } karaokeMusic = false; },
  onScore: (n) => { net.sendEmote(karaokeMsg(n)); missionEvent('sing', null, { score: n }); me.play('cheer'); },
})));
// Curve Runway (DDP, ui/runway-ui.js): while the show is on, the movement
// loop walks the character down the runway and back (runwayStep), the
// camera watching from the photographers' end; the poses play here.
let runwayMusic = false, runwayCam = null, runwaySpin = 0;
const runwayUi = lazyPanel(() => import('./ui/runway-ui.js').then(({ RunwayUI }) => new RunwayUI({
  root: $('runway-panel'),
  wallet,
  onStart: () => {
    runwayMusic = music.on; if (music.on) { music.setOn(false); applyMusicBtn(); }
    runwayCam = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist };
    Object.assign(cam, { yaw: 0, pitch: 0.3, dist: 7 });
  },
  onEnd: () => {
    if (runwayMusic && !music.on) { music.setOn(true); applyMusicBtn(); }
    runwayMusic = false; runwaySpin = 0;
    if (runwayCam) { Object.assign(cam, runwayCam); runwayCam = null; }
    leaveRunwayLine(); // (the walk is over, or was stopped)
    // Step aside off the start, so the next walker has it.
    const st = interior?.stations?.runway?.[0], p = me.root.position;
    if (st && Math.hypot(p.x - st.x, p.z - st.z) < 0.6) { p.x = st.x + 2.3; p.z = st.z + 0.3; me.root.rotation.y = -Math.PI / 2; lastSent = null; }
  },
  onPose: (i, kind, label) => {
    if (!label) { me.play('shrug'); return; } // missed the beat
    interior?.stations?.runway?.[0]?.flash?.();
    sfx.snap();
    for (const o of interior?.audienceNpcs || []) if (Math.random() < 0.6) o.ch.play('clap'); // the audience claps
    if (kind === 'turn') runwaySpin = 0.7;
    else runwayPose(me, kind); // (others see it from the photo's message, onJudge)
  },
  onFinish: (score) => {
    runwayLine.addScore(myId, score);
    net.sendEmote(lineMsg.score(score));
  },
  line: {
    status: () => {
      const now = Date.now(), order = runwayLine.order(now);
      const name = (id) => (id === myId ? nickname : others.nameOf(id) || '?');
      return {
        order: order.map((q) => ({ name: name(q.id), walking: q.walking, me: q.id === myId })),
        board: runwayLine.board().map((r) => ({ name: name(r.id), n: r.n })),
        inLine: runwayLine.has(), full: order.length >= 4,
      };
    },
    join: () => { if (runwayLine.join(Date.now())) runwayHiAt = 0; },
    leave: () => leaveRunwayLine(),
  },
  onJudge: (n, label) => {
    const tier = tierOf(label);
    // Every photo that lands gets a word: one of the list at random.
    const photo = n.kind === 'pose' && tier !== 'm';
    const word = photo ? pickWord() : null, pose = photo ? runwayUi.game?.poses?.[n.i] : null;
    runwayReact(me.root, tier, word);
    net.sendEmote(runwayMsg(tier, word, pose));
  },
  onMedal: (medal, coins) => {
    if (coins) shop.toast(t('grill.medalToast', { coins }));
    me.play(medal ? 'cheer' : 'wave');
    if (medal) for (const o of interior?.audienceNpcs || []) o.ch.play(Math.random() < 0.5 ? 'cheer' : 'clap');
  },
})), { walking: false, game: null, line: null });
// Walking with friends (core/runway-line.js): a line of up to four in the
// runway room. While in it I say so every LINE_HI_S seconds; when it is my
// turn (and stays so a moment, so that two people joining at once settle),
// I am taken to the start and the walk begins.
const runwayLine = new RunwayLine(myId);
let runwayHiAt = 0, runwayTurnFor = 0; // (wall clock: a slow frame rate must not slow the hellos)
function leaveRunwayLine() {
  if (!runwayLine.has()) return;
  runwayLine.leave();
  net.sendEmote(lineMsg.bye());
}
function runwayTick(dt) {
  if (!runwayLine.has()) { runwayTurnFor = 0; return; }
  const now = Date.now();
  runwayLine.setWalking(!!runwayUi.game);
  if (now - runwayHiAt >= LINE_HI_S * 1000) { runwayHiAt = now; net.sendEmote(lineMsg.hi(runwayLine.mine.at, !!runwayUi.game)); }
  if (!runwayUi.game && runwayLine.myTurn(now)) {
    runwayTurnFor += dt;
    if (runwayTurnFor > 0.8) startRunwayTurn();
  } else runwayTurnFor = 0;
}
function startRunwayTurn() {
  runwayTurnFor = 0;
  const st = interior?.stations?.runway?.[0];
  if (!st) { leaveRunwayLine(); return; }
  standUp();
  me.root.position.set(st.x, 0, st.z); me.root.rotation.y = st.ry;
  if (!runwayUi.open) runwayUi.show();
  runwayUi.play().then(() => { if (!runwayUi.game) leaveRunwayLine(); }); // (no sound: can't walk)
  runwayLine.setWalking(true);
  runwayHiAt = 0; // tell everyone right away
  shop.toast(L(roomKit().RUNWAY_TEXT.yourTurn));
}
// One frame of the show: where on the runway, facing which way.
function runwayStep(p, dt) {
  const st = interior?.stations?.runway?.[0], w = runwayUi.walkState();
  if (!st || !w) return 0;
  const z = st.z + (st.z1 - st.z) * w.along;
  const moved = Math.abs(z - p.z);
  p.x = st.x; p.z = z;
  let ry = w.phase === 'back' ? Math.PI : 0;
  if (runwaySpin > 0) { runwaySpin = Math.max(0, runwaySpin - dt); ry += (1 - runwaySpin / 0.7) * Math.PI * 2; }
  me.root.rotation.y = ry;
  return moved > 0.0005 ? 0.32 : 0; // a steady catwalk pace
}
let snapReq = null; // resolved with a copy of the canvas after the next render
let frameReq = null; // called with the canvas right after the next render (game/screen-shot.js)
const photoUi = lazyPanel(() => import('./ui/photo-ui.js').then(({ PhotoUI }) => new PhotoUI({
  root: $('photo-panel'),
  wallet,
  snap: () => new Promise((resolve) => { snapReq = resolve; }),
  onShoot: (on) => {
    document.body.classList.toggle('shooting', on);
    if (on) {
      missionEvent('photo');
      const st = nearestBooth(me.root.position);
      photoCam = { ...cam };
      if (st) { const [x, z] = boothSpot(st); me.root.position.set(x, 0, z); lastSent = null; }
      Object.assign(cam, { yaw: 0, dist: 3.0, pitch: 0.06 });
      me.root.rotation.y = 0; // face the camera
    } else if (photoCam) { Object.assign(cam, photoCam); photoCam = null; }
  },
  countdown: (text) => { $('photo-count').hidden = !text; $('photo-count').textContent = text; },
})));
let photoCam = null;
// The booth you're at, and a free spot in it: friends already posing keep
// their place, and you stand beside them instead of on top of them.
function nearestBooth(p) {
  let best = null, bd = Infinity;
  for (const st of interior?.stations?.photo || []) { const d = Math.hypot(p.x - st.x, p.z - st.z); if (d < bd) { bd = d; best = st; } }
  return best;
}
function boothSpot(st) {
  const others2 = others.list();
  const spots = st.solo ? [0] : [0, -0.6, 0.6, -1.0, 1.0];
  let best = spots[0], room = -1;
  for (const o of spots) {
    const x = st.x + o, z = st.z;
    const near = Math.min(Infinity, ...others2.map((q) => Math.hypot(q.x - x, q.z - z)));
    if (near > 0.55) return [x, z]; // nobody here
    if (near > room) { room = near; best = o; }
  }
  return [st.x + best, st.z];
}
// A prize for your home (the balloon booth's bear): true if new.
const givePrize = (id) => { const added = inventory.add(id); refreshItems(); labelDecor(); return added.length > 0; };
// The claw and ten-second machines. (game/claw-room.js)
const clawUi = lazyPanel(() => import('./game/claw-room.js').then(({ createClawRoom }) => createClawRoom({
  wallet, inventory, receipts, sfx, lowSpec, store: () => interior?.store,
  onWin: () => { refreshItems(); labelDecor(); me.play('cheer'); },
})));
// Arcade: batting cage, shooting galleries and darts (game/arcade.js), from the first room on.
const arcadeGame = createArcadeDoor({
  get interior() { return interior; }, get others() { return others; }, get me() { return me; },
  get net() { return net; }, get activeScene() { return activeScene; }, get nickname() { return nickname; }, get look() { return myLook; }, $, cam, camera, canvas, myId, safety, sfx, shop, give: givePrize,
  renderer, lowSpec,
  link: (topic, onMsg) => import('./net/link.js').then((m) => m.openLink(config.netProvider, { ...config.net, accessToken: () => cloud.accessToken() }, topic, onMsg)),
});
// Board games at the board game café: the panel loads on first use. (game/board-games.js)
const boardGames = createBoardGames({ get interior() { return interior; }, get others() { return others; }, get me() { return me; }, get net() { return net; }, myId, safety, sfx, music, get myLook() { return myLook; }, camera, canvas, get scene() { return activeScene; }, get seated() { return seated; }, sit: (s) => sitDown(s), stand: () => standUp(), seatFree: (s) => !others.seatTaken?.(...peerSpot(s.x, s.z)), get home() { return mode === 'store' ? decorGame.decor : null; }, get shop() { return shop; }, owns: (id) => inventory.has(id), priceLabel: (krw) => '🪙 ' + coinsFor(krw), get wallet() { return wallet; }, t, toast: (m) => shop.toast(m) });
const { galleryUi, hauntUi, battingUi, dartsUi, bowlingUi, climbUi, aimUi, fightUi, openArcade, freshInvite } = arcadeGame;
// Tarot cafés: readings, two readers, the waiting line (game/tarot.js). It
// comes with the room builder (game/room-kit.js) and starts in the first
// tarot café; until then this stand-in answers for it.
const TAROT_IDLE = {
  tarotUi: { open: false, loaded: false, close() {} }, myTicket: null, tarotTurn: null,
  leaveTarotLine() {}, tarotAction: () => null, tarotReader: () => null, tarotTick() {}, tarotOffer: () => null,
};
let tarot = TAROT_IDLE;
const tarotGame = () => (tarot === TAROT_IDLE ? (tarot = roomKit().createTarot(tarotCtx)) : tarot); // (in a room: roomKit() is there)
const tarotCtx = {
  get seated() { return seated; }, get interior() { return interior; }, get clerk() { return clerk; },
  get me() { return me; }, get others() { return others; }, get net() { return net; },
  get nickname() { return nickname; }, get action() { return action; }, set action(v) { action = v; },
  get sendTimer() { return sendTimer; }, set sendTimer(v) { sendTimer = v; }, $, STALE, myId, myLabel,
  refreshWallet, safety, sfx, shop, sitDown, standUp, wallet,
};
// Bumper cars in Modu Land: six a round, a waiting line. (game/bumper.js)
// Downloaded the first time Modu Land's rink is near (bumper.ready() in the
// frame loop); until then it has no button and nothing to draw.
const bumper = lazyPanel(() => import('./game/bumper.js').then(({ createBumper }) => createBumper({
  get interior() { return mode === 'store' ? interior : null; }, get seated() { return seated; },
  get me() { return me; }, get others() { return others; },
  get action() { return action; }, set action(v) { action = v; },
  get sendTimer() { return sendTimer; }, set sendTimer(v) { sendTimer = v; },
  $, STALE, myId, shop, sfx, wallet, input, moveRef, cam, sitDown, standUp, missionEvent: (...a) => missionEvent(...a),
  ridePass: () => rideTickets.covers('bumper'), useRideTicket: () => useRideTicket('bumper'),
})), { tick: () => {}, action: () => null, state: () => {}, onStandUp: () => {}, driving: false, inCar: false });
// Mokdong Ice Rink: skating, jumps and tricks typed in the air. (game/ice-rink.js)
// Downloaded the first time you are inside the rink (iceRink.ready() in the frame loop).
const iceRink = lazyPanel(() => import('./game/ice-rink.js').then(({ createIceRink }) => createIceRink({
  get interior() { return mode === 'store' ? interior : null; }, get seated() { return seated; },
  get me() { return me; }, get others() { return others; },
  get action() { return action; }, set action(v) { action = v; },
  get sendTimer() { return sendTimer; }, set sendTimer(v) { sendTimer = v; },
  get speed01() { return speed01; }, set speed01(v) { speed01 = v; },
  myId, get net() { return net; }, isFriend: (name) => chat?.friendStatus?.(name) === 'friend', isBlocked: (id) => safety.isBlocked(id, others.nameOf(id)),
  $, STALE, input, moveRef, shop, sfx, skatePop: (...a) => skatePop(...a), missionEvent: (...a) => missionEvent(...a),
  collide: (x, z, dx, dz) => activeCollision.move(x, z, dx, dz, myR()),
})), { tick: () => {}, action: () => null, state: () => {}, skating: false });
// The North Pole special (Christmas, until 31 Dec): MODU AIR's desk at Gimpo,
// the flight, the ice field, the Igloo Café and Santa's house. (game/arctic.js)
// Downloaded at the desk (arctic.ready() in the frame loop) or with the Arctic Book.
const arctic = lazyPanel(() => import('./game/arctic.js').then(({ createArctic }) => createArctic({
  get interior() { return mode === 'store' ? interior : null; }, get me() { return me; },
  shop, wallet, sfx, $, labels: $('labels'), placeLabels, makeNpc: (name, look) => makeNpc($('labels'), name, { ...randomLook(), ...look }),
  refresh: () => { refreshWallet(); action = STALE; },
  // Through a door of the room I'm in into the next (the desk's gate → the North Pole → the Igloo Café), as enterHaunted.
  enterInner: (store) => { if (mode !== 'store') return; const front = interior.front; standUp(); if (clerk) { clerk.tag.style.display = 'none'; clerk.bubble?.remove(); clerk.bubble = null; } enterStore({ ...front, store, parkFront: front }); hauntFade(); },
  // The same, but out of the room behind me (the cabin → Rovaniemi: the way back leads to the gate, not onto the plane).
  swapInner: (store) => { const front = interior?.front; if (mode !== 'store' || !front?.parkFront) return; standUp(); enterStore({ ...front.parkFront, store, parkFront: front.parkFront }); hauntFade(); },
  myId, camera: cam, peopleHere: () => [...others.players].filter(([, q]) => q.ch.root.parent === activeScene && q.ch.root.visible).map(([id, q]) => ({ id, x: q.ch.root.position.x, z: q.ch.root.position.z, root: q.ch.root, name: q.name, ek: q.target?.ek, ry: q.target?.ry, st: q.target })), serve: (name) => { if (held) return false; holdNew({ kind: 'coffee', sips: COFFEE_SIPS, name }); return true; }, // (the cabin: who is aboard, a drink in the hand)
  bagIcons: () => bag.items.map((e) => describeEntry(e).emoji), look: () => myLook, renderer, // (security's X-ray and the passport: game/arctic-border.js)
  backToPark: () => backToPark(), career, myName: () => nickname, get seated() { return seated; }, sitDown: (s) => sitDown(s), standUp: () => standUp(), // (the elves' gift wrapping: a part-time shift)
  items: ITEMS, outfit: (id) => { outfitAction(id); action = STALE; }, owns: (id) => inventory.has(id), wearing: (id) => isWorn(ITEMS[id], myLook), // (the souvenir shop)
  fishShow, showCatch, fishLanded: (f, auto) => { playCounts.fish(); weeklyTitles.landed(f.rarity, auto); }, showFishBook: (...a) => fishBookUi.show(...a), rod: () => rodSkins.equipped, // (ice fishing, as at the Han River)
  titleFresh: () => weeklyTitles.fresh(), input, setLook, worn: () => currentLook, rpc: (fn, args) => (cloud.client ? cloud.client.rpc(fn, args) : Promise.resolve({ error: { message: 'offline' } })), // (the Arctic Circle title, supabase/213)
})), { tick: () => {}, action: () => null, acts: () => [], hideLabels: () => {}, fishing: false, pose: null, state: () => {}, exit: () => false });
// Mini basketball on Olympic Park's Peace Plaza. (game/basketball.js)
const basketball = createBasketball({
  get map() { return map; }, get mode() { return mode; }, get me() { return me; },
  get action() { return action; }, set action(v) { action = v; }, get riding() { return riding; },
  get seated() { return seated; },
  get manualCamT() { return manualCamT; }, set manualCamT(v) { manualCamT = v; },
  get speed01() { return speed01; }, set speed01(v) { speed01 = v; }, $, STALE, cam, scene, setAutoWalk, sfx,
  shop, wallet,
});
const { basketUi, nearCourt, basketTick } = basketball;
// The folk games yard in Namsangol Hanok Village: yutnori, tuho, jegichagi
// and neolttwigi with the locals. (game/folk-yard.js)
const folkYard = createFolkYard({
  get map() { return map; }, get mode() { return mode; }, get me() { return me; },
  get action() { return action; }, set action(v) { action = v; },
  $, STALE, scene, shop, wallet, randomLook, dayKey, refreshWallet: () => refreshWallet(),
  myId, get net() { return net; }, get others() { return others; }, safety, sfx,
});
onLanguageChange(() => folkYard.relabel());
// Modu Land's balloon clown on platform shoes. (game/balloon-clown.js)
const balloonClown = createBalloonClown({
  get me() { return me; }, get held() { return held; }, get action() { return action; }, set action(v) { action = v; },
  $, STALE, shop, wallet, randomLook, refreshWallet: () => refreshWallet(), handReady: () => handReady(), holdNew: (h) => holdNew(h), setHeld: (h) => setHeld(h),
});
onLanguageChange(() => balloonClown.relabel());
// Modu Land's ticket guide at the island's gate, and the booth below. (game/park-tickets.js)
const parkTickets = createParkTickets({
  get interior() { return mode === 'store' ? interior : null; }, get action() { return action; }, set action(v) { action = v; },
  $, STALE, shop, sfx, wallet, randomLook, tickets: rideTickets, refreshWallet: () => refreshWallet(),
  passName: () => L(DAY_PASS_TEXT.rides), buyRidePass: () => buyRidePass(),
});
onLanguageChange(() => parkTickets.relabel());
// Modu Land's mirror maze: a clock from the door to the far side. (game/mirror-maze.js)
const mirrorMaze = createMirrorMaze({ shop });
// Olympic Park skate park: tricks, grinds and combos. (game/skate.js)
const skate = createSkate({
  get map() { return map; }, get inSkate() { return inSkate; }, set inSkate(v) { inSkate = v; },
  get skateTk() { return skateTk; }, set skateTk(v) { skateTk = v; },
  get sendTimer() { return sendTimer; }, set sendTimer(v) { sendTimer = v; }, get mode() { return mode; },
  get action() { return action; }, set action(v) { action = v; }, get riding() { return riding; },
  get me() { return me; }, get skateY() { return skateY; }, set skateY(v) { skateY = v; },
  get speed01() { return speed01; }, $, STALE, garage, sfx, shop, skater,
});
const { skatePop, SKATE_TEXT, skateTick } = skate;

// Olympic Park Pool: swimming, races and diving (game/pool.js). It comes
// with the room builder (game/room-kit.js) and starts the first time the pool
// hall is built; until then this stand-in answers for it.
const POOL_IDLE = {
  pool: { act: null, slow: 1, mode: null, tube: false }, poolLog: { s: {} },
  onPoolRace() {}, endRace() {}, wearingSwim: () => false, poolMore: () => [], poolAction: () => null, poolTick() {},
};
let poolGame = POOL_IDLE;
const startPool = () => (poolGame = roomKit().createPool(poolCtx));
const poolCtx = {
  get currentLook() { return currentLook; }, get myLook() { return myLook; },
  get action() { return action; }, set action(v) { action = v; }, get mode() { return mode; },
  get interior() { return interior; }, get others() { return others; }, get me() { return me; },
  get net() { return net; }, get nickname() { return nickname; },
  get signsTranslated() { return signsTranslated; }, get seated() { return seated; },
  get speed01() { return speed01; }, set speed01(v) { speed01 = v; }, get clerk() { return clerk; }, $, STALE,
  cam, camera, hiringRedraws, myId, refreshWallet, safety, setLook, sfx, shop, skatePop, wallet,
};

// Playing at a busking zone: start/stop, tips and the busking song. (game/busking-play.js)
const buskPlay = createBuskingPlay({
  get me() { return me; }, get mode() { return mode; }, get action() { return action; }, set action(v) { action = v; },
  busking, myLabel, musicCafe, music, applyMusicBtn, musicOffNote, sfx, shop, $, STALE,
});
const { stopBusking, buskTip, updateBuskMusic, buskerAct } = buskPlay;
// Name tag studio: emblems and name colours (a place to spend coins).
const emblems = new EmblemCollection();
const emblemUi = lazyPanel(() => import('./ui/emblem-ui.js').then(({ EmblemUI }) => new EmblemUI({
  root: $('emblem-panel'),
  owned: emblems,
  wallet,
  name: nickname,
  rename: (raw) => renameMe(raw),
  renameInfo: () => renameInfo(),
  getLook: () => myLook,
  wearLook: (patch) => {
    myLook = { ...myLook, ...patch };
    for (const k of Object.keys(patch)) if (patch[k] == null) delete myLook[k];
    saveLook(myLook);
    setLook(myLook);
    me.play('cheer');
  },
})));
// A name changed elsewhere (another device, an operator) shows here too.
if (config.netProvider === 'supabase' && !testRoom) {
  askMyServerName({ cloud, myId, name: nickname, claimChatId, onTaken: () => offerSignIn({ cloud, wallet, shop, name: nickname, t }) }).then((real) => { if (real) renameMe(real, { fromServer: true }); });
}
// Information Center, and route guides to the places it lists.
function guideToPlace(to) {
  if (to.store) {
    const it = storefronts.get(to.store);
    if (!it) return false;
    if (interior) leaveStore();
    setGuide({ kind: 'store', id: it.store.id, x: (it.go || it.door).x, z: (it.go || it.door).z, label: localName(it.store.name, getLanguage()) });
    return true;
  }
  const z = zones.items.find((i) => i.zone.id === to.zone);
  if (!z) return false;
  if (interior) leaveStore();
  setGuide({ kind: 'zone', id: z.zone.id, x: z.x, z: z.z, label: localName(z.zone.name, getLanguage()) });
  return true;
}
// Information Centers: which district a place is in, the shops of a
// district, and the nearest shop of a kind (the name tag workshops).
const dBoxes = districtBoxes(map);
// The street's everyday songs: calm, bouncy or dreamy by the hour, the weather and the neighbourhood.
// (game/street-music.js, loaded the first time the music is on; until then, and if it can't load, the lo-fi.)
const streetMusic = setInterval(() => {
  if (!music.on) return;
  clearInterval(streetMusic);
  import('./game/street-music.js').then((m) => m.startStreetMusic(music, () => ({ hour: hourNow(), wet: WET.has(weather.kind), place: mode === 'street' && me ? districtAt(dBoxes, me.root.position.x, me.root.position.z) : null }))).catch(() => {});
}, 3000);
const storeAt = (st) => placeOf(st, region.center, llToLocal);
const districtOfStore = (st) => st.district || districtAt(dBoxes, ...storeAt(st));
// "알바급구!" posters for the shops that hire (core/hiring-ads.js): on the
// empty ad lots nearest each Seongsu job, a few more there for the jobs in
// other districts (Seongsu is where everyone starts), on a wall down the
// street in districts without empty lots, as slides on the square's screen,
// and a paper sign by each hiring shop's door.
{
  const signLang = () => (signsTranslated ? getLanguage() : 'en');
  const jobs = storefronts.items.filter((i) => !i.alt && jobOf(i.store)).map((i) => ({
    item: i, id: i.store.id, x: i.door.x, z: i.door.z, district: districtOfStore(i.store),
    ad: { job: jobOf(i.store), shopNames: i.store.name, district: districtOfStore(i.store), color: i.store.colors?.sign },
  }));
  const spotById = Object.fromEntries(adPosters.spots.map((sp) => [sp.id, sp]));
  const used = new Set();
  const free = () => adPosters.spots.filter((sp) => !used.has(sp.id) && adPosters.posters[sp.id]);
  // One "buy me a coffee" poster per district (core/support-poster.js), on
  // the free ad lot nearest the subway exit (or the square), before the
  // hiring posters take theirs. Never more than one per district.
  if (/^https:\/\//.test(config.supportUrl)) {
    const hubs = {};
    const dOf = (x, z) => districtAt(dBoxes, x, z) || 'map';
    for (const b of dBoxes) hubs[b.id] = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 };
    for (const st of subwayStations) { const [x, z] = st.exits[0].at; hubs[dOf(x, z)] = { x, z }; }
    if (square) hubs[dOf(square.x, square.z)] = { x: square.x, z: square.z };
    const spotDistrict = (sp) => dOf(sp.front.x, sp.front.z);
    // Spot ids repeat across districts; setPoster reaches the last one.
    const spots = adPosters.spots.filter((sp) => spotById[sp.id] === sp).map((sp) => ({ ...sp, b: { d: spotDistrict(sp) } }));
    const picked = pickSupportSpots(spots, hubs, (sp) => adPosters.posters[sp.id] && !used.has(sp.id));
    const qrUrl = (import.meta.env.BASE_URL || '/') + 'ads/support-qr.png';
    const label = config.supportUrl.replace(/^https:\/\/(www\.)?/, '');
    // One poster texture shared by every district (they're all the same
    // picture; one canvas each was 10 identical copies).
    const tex = supportTexture(signLang(), { qrUrl, label });
    hiringRedraws.push(tex.redraw);
    for (const [d, hub] of Object.entries(hubs)) {
      if (picked[d] && picked[d].dist < 300 && adPosters.setPoster(picked[d].id, tex)) {
        used.add(picked[d].id); supportPlaces.push([d, 'spot', picked[d].id]);
        continue;
      }
      // A district can name the wall itself (region.json districts[].supportWall,
      // a point on it in world metres), e.g. Seoul Square's back.
      const named = (region.districts || []).find((r) => r.id === d)?.supportWall;
      if (named) {
        const nw = wallNear(map.buildings, named[0], named[1], 4);
        if (!nw) continue;
        const poster = wallPoster(tex, nw, Math.min(nw.h - 3 * PEOPLE_K, 6.4 * PEOPLE_K), Math.min(5.6 * PEOPLE_K, nw.len - 0.6 * PEOPLE_K));
        scene.add(poster);
        farExtras.push(poster);
        supportPlaces.push([d, 'wall', [Math.round(nw.x), Math.round(nw.z), nw.nx, nw.nz, nw.h]]);
        continue;
      }
      // No free lot nearby: the nearest tall wall to the hub.
      const edges = [];
      for (const bd of map.buildings) {
        if ((bd.d || 'map') !== d || (bd.h || 10) < 7 * PEOPLE_K || bd.custom) continue; // (custom: a landmark draws it, e.g. a glass station hall)
        bd.p.forEach(([x1, z1], i) => {
          const [x2, z2] = bd.p[(i + 1) % bd.p.length];
          if (Math.hypot(x2 - x1, z2 - z1) < 7 * PEOPLE_K) return;
          const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
          edges.push({ mx, mz, dist: Math.hypot(mx - hub.x, mz - hub.z) });
        });
      }
      edges.sort((p, q) => p.dist - q.dist);
      let wall = null;
      for (const e of edges) {
        if (e.dist < 12 || e.dist > 300) continue;
        const w = wallNear(map.buildings, e.mx, e.mz, 7 * PEOPLE_K);
        if (!w || (w.b.d || 'map') !== d || w.b.hanok || w.h < 7 * PEOPLE_K) continue; // (not over a hanok's posts and eaves)
        // Facing the hub side, not over a subway entrance or a shop's sign.
        if ((hub.x - w.x) * w.nx + (hub.z - w.z) * w.nz < 0) continue;
        if (allExits.some((ex) => Math.hypot(ex.at[0] - w.x, ex.at[1] - w.z) < 14 * PEOPLE_K)) continue;
        if (storefronts.items.some((o) => Math.hypot(o.group.position.x - w.x, o.group.position.z - w.z) < 7 * PEOPLE_K)) continue;
        // No street tree right in front hiding it.
        if (treeSpots.some(([x, z]) => {
          const ahead = (x - w.x) * w.nx + (z - w.z) * w.nz, along = Math.abs((x - w.x) * w.nz - (z - w.z) * w.nx);
          return ahead > 0 && ahead < 14 * PEOPLE_K && along < 5.5 * PEOPLE_K;
        })) continue;
        wall = w; break;
      }
      if (!wall) continue;
      const w = Math.min(5.6 * PEOPLE_K, wall.len - PEOPLE_K);
      const poster = wallPoster(tex, wall, Math.min(wall.h - w * 0.32 - PEOPLE_K, 6.4 * PEOPLE_K), w);
      scene.add(poster);
      farExtras.push(poster);
      supportPlaces.push([d, 'wall', [Math.round(wall.x), Math.round(wall.z), wall.nx, wall.nz, wall.h]]);
    }
  }
  const putOnSpot = (j, spotId) => {
    const sp = spotById[spotId];
    used.add(spotId);
    const meters = Math.hypot(sp.front.x - j.x, sp.front.z - j.z);
    const tex = hiringTexture({ ...j.ad, meters }, signLang());
    if (adPosters.setPoster(spotId, tex)) { hiringRedraws.push(tex.redraw); hiringPlaces.push([j.id, 'spot', spotId, Math.round(meters)]); }
  };
  // Two empty lots per job within a short walk.
  for (let round = 0; round < 2; round++) {
    const got = assignSpots(jobs, free(), 260);
    for (const j of jobs) if (got[j.id]) { putOnSpot(j, got[j.id].spot); j.local = true; }
  }
  // Jobs far from any empty lot: one poster in Seongsu, near where people
  // start (the square), and one on a wall near the shop.
  const hub = square ? { x: square.x, z: square.z } : { x: 0, z: 0 };
  for (const j of jobs.filter((q) => !q.local)) {
    const got = assignSpots([{ id: j.id, x: hub.x, z: hub.z }], free(), 400);
    if (got[j.id]) putOnSpot(j, got[j.id].spot);
    const ry = j.item.group.rotation.y, f = j.item.group.position;
    const nx = Math.sin(ry), nz = Math.cos(ry), ax = Math.cos(ry), az = -Math.sin(ry);
    for (const k of [14, -14, 20, -20, 26, -26, 34, -34]) {
      const wall = wallNear(map.buildings, f.x + ax * k - nx * 0.5, f.z + az * k - nz * 0.5, 6 * PEOPLE_K);
      if (!wall || wall.d > 4 || wall.nx * nx + wall.nz * nz < 0.9 || wall.h < 8 * PEOPLE_K) continue;
      // Not over another shop's sign.
      if (storefronts.items.some((o) => Math.hypot(o.group.position.x - wall.x, o.group.position.z - wall.z) < 6 * PEOPLE_K)) continue;
      const w = Math.min(5.6 * PEOPLE_K, wall.len - PEOPLE_K);
      const tex = hiringTexture({ ...j.ad, meters: Math.hypot(wall.x - j.x, wall.z - j.z) }, signLang());
      const poster = wallPoster(tex, wall, Math.min(wall.h - w * 0.32 - PEOPLE_K, 7.2 * PEOPLE_K), w);
      scene.add(poster);
      farExtras.push(poster);
      hiringRedraws.push(tex.redraw);
      hiringPlaces.push([j.id, 'wall', [Math.round(wall.x), Math.round(wall.z), +wall.nx.toFixed(2), +wall.nz.toFixed(2)]]);
      break;
    }
  }
  // Paper sign by the door.
  for (const j of jobs) {
    const tex = doorSticker(j.item.group, localName(JOB_TEXT.sticker, signLang()));
    hiringRedraws.push((l) => tex.redraw(localName(JOB_TEXT.sticker, l)));
  }
  // The square's big screen: a hiring slide after every few house ads.
  if (billboard) {
    const slides = jobs.map((j) => ({ seconds: 7, anim: (g) => drawHiring(g, j.ad, signLang()) }));
    let k = 0;
    for (let i = 3; i < billboard.slides.length && slides.length; i += 5) billboard.slides.splice(i, 0, slides[k++ % slides.length]);
  }
}
function nearestStore(test) {
  const p = myPlace(); // inside a shop: from its door
  let best = null, bd = Infinity;
  for (const it of storefronts.items) {
    if (!test(it.store)) continue;
    const d = Math.hypot(it.door.x - p.x, it.door.z - p.z);
    if (d < bd) { bd = d; best = it.store.id; }
  }
  return best;
}
const infoUi = lazyPanel(() => import('./ui/info-ui.js').then(({ InfoUI }) => new InfoUI({
  root: $('info-panel'),
  guide: guideToPlace,
  career,
  toast: (m) => shop.toast(m),
  places: {
    districtOf: (to) => {
      if (to.store) { const st = storeData.find((x) => x.id === to.store); return st ? districtOfStore(st) : null; }
      const z = zones.items.find((i) => i.zone.id === to.zone);
      return z ? districtAt(dBoxes, z.x, z.z) : null;
    },
    storesIn: (d) => storeData.filter((st) => st.category !== 'home' && st.category !== 'info' && storefronts.get(st.id) && districtOfStore(st) === d),
    nearest: (workshop) => nearestStore((st) => st.workshop === workshop),
  },
})));
// The first-time hint waits until the daily check-in card is closed.
if (onboard === 0) { // first time: just the high five, nothing else in the way
  const box = $('info-hint');
  const p0 = document.createElement('p');
  p0.textContent = L(ONBOARD_TEXT.hi5);
  // The controls line goes in the same card instead of a second one on top of
  // it (phones had both stacked over the street).
  const p1 = document.createElement('p');
  p1.className = 'fine';
  p1.textContent = t(input.isTouch ? 'help.mobile' : 'help.desktop');
  box.replaceChildren(p0, p1);
  box.hidden = false;
  dismissHelp();
} else setTimeout(function infoHintWhenFree() {
  if (!$('daily-panel').hidden) { setTimeout(infoHintWhenFree, 1500); return; }
  showInfoHint($('info-hint'), { onGo: () => guideToPlace({ store: nearestStore((st) => st.workshop === 'info') || 'info-center' }) });
}, 2500); // after the daily card would have opened (1.2 s)
// Jjimjilbang: hot kiln and ice room, and the sheep towel.
const saunaUi = lazyPanel(() => import('./ui/sauna-ui.js').then(({ SaunaUI }) => new SaunaUI({
  root: $('sauna-panel'),
  log: new SaunaLog(),
  onEnter: (kind) => showBubble(myLabel, $('labels'), kind === 'hot' ? '🥵' : '🥶', 4000),
  onLeave: (kind, done) => { if (done) { me.play('cheer'); showBubble(myLabel, $('labels'), kind === 'hot' ? '😌' : '😆'); } },
  towel: saunaTowel, // (taken back a game day after you sneak out in it)
})));
// Poses held while doing something: the gym, fishing, dancing in a club.
// Others see them too (the "ac" field).
let dancing = false;
let debugPose = null;
function currentActivity() {
  if (debugPose) return debugPose; // (?debug: __mk.forcePose)
  if (prayer.pose) return prayer.pose; // praying at an altar (game/prayer.js)
  if (holyWater.pose) return holyWater.pose; // the sign of the cross at the cathedral's font (game/holy-water.js)
  if (mode === 'street' && snowman.pose) return snowman.pose; // gathering snow, rolling a snowball
  const own = mode === 'street' ? bukhan.fallen && 'trip' : arctic.pose;
  if (own) return own; // (or driving huskies in Rovaniemi) tripped running on Bukhansan: a tumble, then sat on the ground a moment (core/model-pack.js)
  if (poolGame.pool.act) return poolGame.pool.act; // in the pool: swimming, a tube, arms up for a dive
  if (listenBar.listening) return 'listen'; // headphones on at the record café
  if (seated && !seated.lie && held?.kind === 'book' && bookUi.open) return 'read'; // reading on any seat (a bench, a picnic mat, a café chair)
  if (seated?.mat) return seated.lie ? 'mat' : 'matsit'; // a picnic mat (Han River park, Seoul Forest): lying or sitting
  if (seated?.lie) return bodyPillow.hug(seated) || 'lie'; // a clinic bed, the operating table, a bed at home (with a body pillow on it: hugging it)
  if (seated?.recline) return 'recline'; // a recliner at home: leant back, feet up
  if (seated?.bumper != null) return 'bumper'; // in a bumper car: sat back, hands on the wheel
  if (dancing || busking.performing) return 'dance'; // (busking: playing on the stage)
  if (gymUi.open) return gymUi.pose; // (the gym, a yoga mat, a reformer)
  const fishing = fishingUi.open ? fishingUi.state : arctic.fishing;
  if (fishing) return fishing === 'reel' ? 'reel' : 'fish'; // reeling in: the reel clip
  return null;
}
// Gym: each finished set makes walking a tiny bit faster.
const gymUi = lazyPanel(() => import('./ui/gym-ui.js').then(({ GymUI }) => new GymUI({
  root: $('gym-panel'),
  log: gymLog,
  onRep: () => { if (!gymUi.pose) me.play('cheer'); },
  onSet: (boost, kind) => { missionEvent('workout'); showBubble(myLabel, $('labels'), kind === 'yoga' ? '🧘' : kind === 'reformer' ? '✨' : '💪'); sfx.pop?.(); },
})), { pose: null, kind: null });
// The studio's free mats and reformers (the ones nobody is on).
const STUDIO_ACT = {
  yoga: { en: 'Join the yoga class', ko: '요가 수업 함께하기', ja: 'ヨガのクラスに参加', zh: '加入瑜伽课' },
  reformer: { en: 'Pilates on the reformer', ko: '리포머 필라테스', ja: 'リフォーマーでピラティス', zh: '核心床普拉提' },
};
const studioSpot = (p) => interior?.stations?.studio?.find((s) => !s.npc && Math.hypot(p.x - s.x, p.z - s.z) < (s.kind === 'yoga' ? 0.95 : 0.9));
// Library books: carry one, read it sitting anywhere.
const BOOK_PAGE_KEY = 'mk.bookPages';
const bookPages = (() => { try { return JSON.parse(localStorage.getItem(BOOK_PAGE_KEY) || '{}') || {}; } catch { return {}; } })();
// 효재어학당: the course book opens when you sit at a desk or talk to the
// teacher.
const ACADEMY_OPEN = { en: 'Courses', ko: '수강 신청 · 수업', ja: '受講・授業', zh: '报名 · 上课' };
const academyUi = lazyPanel(async () => {
  const [{ AcademyUI }, { Academy }] = await Promise.all([import('./ui/academy-ui.js'), import('./core/academy.js')]);
  return new AcademyUI({
  root: $('academy-panel'),
  academy: new Academy(),
  name: () => nickname,
  onReward: (n) => { wallet.add(n, undefined, { r: 'academy' }); refreshWallet(); },
  sfx: () => sfx.pop?.(),
  // Word study (game/word-study.js, supabase/092_vocab.sql), in the same panel.
  onWords: () => import('./game/word-study.js').then((m) => (wordStudy ??= m.createWordStudy({ root: $('academy-panel'), cloud, wallet, refreshWallet, toast: (msg) => shop.toast(msg), sfx: () => sfx.pop?.(), back: () => academyUi.show() })).show()),
});
});
let wordStudy = null;
// Notice boards: in Supabase when signed in to it, else on this device.
let boardBackend = null;
function boardStore() {
  const live = cloud.status === 'cloud' && cloud.client && cloud.user;
  if (live && !(boardBackend instanceof SupabaseBoard)) boardBackend = new SupabaseBoard(cloud.client, cloud.user.id);
  if (!live && !boardBackend) boardBackend = new LocalBoard();
  return boardBackend;
}
const boardUi = new BoardUI({ root: $('board-panel'), store: boardStore, name: () => nickname, toast: (m) => shop.toast(m) });
// Love locks on the Namsan summit: in Supabase when signed in to it (the
// coins are taken there too, with the note), else on this device.
let lockBackend = null;
function loveLockStore() {
  const live = cloud.status === 'cloud' && cloud.client && cloud.user;
  if (live && !(lockBackend instanceof SupabaseLoveLocks)) lockBackend = new SupabaseLoveLocks(cloud, wallet);
  if (!live && !lockBackend) lockBackend = new LocalLoveLocks(wallet);
  return lockBackend;
}
const loveLockUi = lazyPanel(() => import('./ui/love-lock-ui.js').then(({ LoveLockUI }) => new LoveLockUI({
  root: $('love-lock-panel'), store: loveLockStore, wallet, name: () => nickname, toast: (m) => shop.toast(m),
  onHung: () => { refreshWallet(); me.play('cheer'); },
  // A lock for two: friends standing next to me at the heart.
  friends: () => (namsanWalk.awayFromHeart(me.root.position) ? [] : others.nearbyFree(me.root.position.x, me.root.position.z, PAIR_RADIUS)
    .filter((o) => chat?.friendStatus?.(o.name) === 'friend' && !safety.isBlocked(o.id, o.name))),
  send: (m) => net.sendEmote(m), myId,
})), { busy: false });
// My lantern on Jogyesa's canopy (game/temple-lanterns-near.js).
const templeMonks = createTempleMonksNear({ scene, offsets: Object.fromEntries((region.districts || []).map((d) => [d.id, d.offset])) }); // monks at Jogyesa and Bongeunsa
const templeLanterns = createTempleLanterns({
  scene, off: palaceAt, labels: $('labels'), root: $('temple-panel'), cloud, wallet, name: () => nickname, toast: (m) => shop.toast(m),
  onHung: () => { refreshWallet(); me.play('clap'); },
});
const loveLockActs = () => [
  { key: 'lovelock-hang', label: '🔒 ' + L(LOCK_LABELS.hang), run: () => loveLockUi.show('write') },
  { key: 'lovelock-read', label: '💌 ' + L(LOCK_LABELS.read), run: () => loveLockUi.show('list') },
];
// Cheonggyecheon's lantern festival (core/lanterns.js): float a wish lantern
// from the walkway in the wish corner, read about the procession mural.
const festStream = streams.findIndex((s) => s.lanterns);
let myWish = null, lastWishAt = -1e9;
// Where p is in the festival stream's frame, when down by its water.
function festFrame(p) {
  if (festStream < 0 || byStream?.i !== festStream || !byStream.low || byStream.stair) return null;
  const s = streams[festStream];
  const [u, v] = streamUV(s, p.x, p.z);
  return { s, u, v };
}
const wishSpot = (p) => { const f = festFrame(p); return f && canFloat(f.s, f.u, f.v) ? f : null; };
const muralSpot = (p) => { const f = festFrame(p), m = f && muralSign(f.s); return m && Math.hypot(f.u - m.u, f.v - m.v) < 2.2 ? m : null; };
const wishUi = lazyPanel(() => import('./ui/wish-ui.js').then(({ WishUI }) => new WishUI({
  root: $('wish-panel'), wallet,
  onFloat: (c, w) => {
    const f = wishSpot(me.root.position);
    if (!f) return false;
    const now = Date.now() / 1000;
    if (now - lastWishAt < WISH.cooldown) { shop.toast(L(WISH_WORDS.wait)); return false; }
    if (!wallet.spend(WISH.price, { name: WISH_WORDS.float, at: streams[festStream].name })) { shop.toast(fmt(L(WISH_WORDS.poor), { n: WISH.price })); return false; }
    refreshWallet();
    lastWishAt = now;
    const ww = (f.s.water || 8) / 2;
    const L0 = { id: Math.random().toString(36).slice(2, 10), c, w, u0: Math.min(Math.max(f.u, wishFrom(f.s)), wishTo(f.s) - 6), v: Math.sign(f.v) * (ww - 0.6), t0: now };
    streamModels.userData.wish?.add(L0, nickname);
    myWish = L0;
    lastSent = null; // others see it at once
    me.play('clap');
    sfx.pop?.();
    showBubble(myLabel, $('labels'), '🏮 ' + L(WISHES[w]), 3500);
    shop.toast(L(WISH_WORDS.done));
    return true;
  },
})));
const wishAct = () => ({ key: 'wish-float', label: `🏮 ${L(WISH_WORDS.float)} · 🪙 ${WISH.price}`, run: () => wishUi.show('wish') });
const muralAct = () => ({ key: 'mural', label: '📜 ' + L(WISH_WORDS.mural), run: () => wishUi.show('mural') });
// Bukchon (data/bukchon.js): the 8 Views photo walk, the Open House's hanok
// parts, the magpie's persimmons, the Quiet Zone, and the craft workshops.
const bukchonAt = (region.districts || []).find((d) => d.id === BUKCHON.district)?.offset || null;
const viewBook = new ViewBook(), partBook = new PartBook();
// Bukchon's hill (data/bukchon.js ground): how high the street is at (x, z).
// In the yard of a home open to visitors, the ground is its flat terrace.
const visitYards = map.buildings.filter((b) => b.visit).map((b) => ({ x0: Math.min(...b.p.map((q) => q[0])), x1: Math.max(...b.p.map((q) => q[0])), z0: Math.min(...b.p.map((q) => q[1])), z1: Math.max(...b.p.map((q) => q[1])), y: b.lv || 0 }));
const bukchonLanes = map.roads.filter((r) => r.d === BUKCHON.district && r.k === 'walk').map((r) => ({ p: r.p, w: r.w, x0: Math.min(...r.p.map((q) => q[0])) - r.w, x1: Math.max(...r.p.map((q) => q[0])) + r.w, z0: Math.min(...r.p.map((q) => q[1])) - r.w, z1: Math.max(...r.p.map((q) => q[1])) + r.w }));
function bukchonY(x, z) {
  if (!bukchonAt) return 0;
  for (const v of visitYards) if (x > v.x0 && x < v.x1 && z > v.z0 && z < v.z1) return v.y;
  const y = bukchonGround(x - bukchonAt[0], z - bukchonAt[1]);
  // On an alley you stand on its paving, which is drawn LANE_UP over the hill
  // (core/bukchon-models.js); feet used to sink into it on the way up.
  if (y <= 0.001 || !bukchonLanes.length) return y;
  let near = 1;
  for (const r of bukchonLanes) {
    if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue;
    for (let i = 1; i < r.p.length && near > 0; i++) {
      const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      near = Math.min(near, Math.max(0, (Math.hypot(x - ax - dx * t, z - az - dz * t) - r.w / 2) / 0.4)); // (0 on the paving, 1 from 40 cm off it)
    }
  }
  return y + 0.02 + (LANE_UP - 0.02) * (1 - near);
}
// Villagers in hanbok, men and women, strolling the alleys inside the wall.
const HANBOK_WOMEN = [['yellow-red', 'long'], ['pink-navy', 'bun'], ['mint-pink', 'pony'], ['pink-navy', 'bob'], ['yellow-red', 'bun']];
const HANBOK_MEN = [['baji-blue', 'short'], ['durumagi-lilac', 'crop'], ['baji-navy', 'pomp'], ['durumagi-gray', 'short'], ['baji-jade', 'crop']];
const bukchonIn = (x, z) => !!bukchonAt && inPolygonXZ(x - bukchonAt[0], z - bukchonAt[1], [[BUKCHON.area[0], BUKCHON.area[1]], [BUKCHON.area[2], BUKCHON.area[1]], [BUKCHON.area[2], BUKCHON.area[3]], [BUKCHON.area[0], BUKCHON.area[3]]]);
const hanbokNpcs = bukchonAt ? new StreetNpcs(scene, $('labels'), roadGraph, BUKCHON.villagers.map(([x, z]) => ({ id: 'bukchon', x: x + bukchonAt[0], z: z + bukchonAt[1] })), 2, {
  keepIn: bukchonIn,
  phrases: PHRASES.bukchon,
  groundY: bukchonY,
  who: (i) => {
    const [set, hairStyle] = (i % 2 ? HANBOK_MEN : HANBOK_WOMEN)[Math.floor(i / 2) % 5];
    return { name: (i % 2 ? ['민준', '도하', '선우', '이준', '주호'] : ['소연', '지유', '하윤', '예나', '서아'])[Math.floor(i / 2) % 5], look: { ...randomLook(), hairStyle, ...hanbokById(set).wear } };
  },
}) : null;

const bukchonMarks = bukchonAt ? new BukchonMarks(scene, bukchonAt) : null;
bukchonMarks?.taken(viewBook);
// Bukchon sits open on the field: its hanok and hill are built at once and
// seen from Yulgok-ro; the stone walls are only the hill's retaining walls.
const openHanok = [];
// Hanok inside a district's enclosure wait for the first visit; the rest
// are built at once.
const inEnclosure = (d, b) => {
  if (!d.enclosure) return false;
  const [ax, az, bx, bz] = d.enclosure.box, [ox, oz] = d.offset;
  return b.p.every(([x, z]) => x >= Math.min(ax, bx) + ox && x <= Math.max(ax, bx) + ox && z >= Math.min(az, bz) + oz && z <= Math.max(az, bz) + oz);
};
const HANOK_CELL = QUARTER ? 24 : 64, hanokLater = []; // (hanokLater: made when near, game/later-cells.js)
for (const d of map.meta?.districts || []) {
  const hanoks = map.buildings.filter((b) => b.hanok && b.d === d.id && !inEnclosure(d, b));
  if (!hanoks.length) continue;
  // In blocks of 64 m, so the ones behind you aren't drawn, and a block more
  // than 90 m away shows its plain version (Bukchon has ~300 hanok at ~900
  // triangles each: all of them in full was 260k triangles a frame).
  const cells = new Map();
  for (const b of hanoks) {
    const k = Math.floor(b.p[0][0] / HANOK_CELL) + ',' + Math.floor(b.p[0][1] / HANOK_CELL);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(b);
  }
  for (const list of cells.values()) {
    const cx = list.reduce((s, b) => s + b.p[0][0], 0) / list.length, cz = list.reduce((s, b) => s + b.p[0][1], 0) / list.length;
    const make = function* () { // (a house at a time: game/later-cells.js)
      const lod = new THREE.LOD();
      lod.position.set(cx, 0, cz);
      for (const [far, from] of [[false, 0], [true, QUARTER ? 32 : 90]]) {
        const g = yield* hanokSteps(list, { far });
        g.position.set(-cx, 0, -cz);
        g.traverse((o) => { if (o.isMesh) { o.castShadow = !far; o.receiveShadow = true; } });
        lod.addLevel(g, from);
      }
      scene.add(lod);
      return lod;
    };
    if (QUARTER) hanokLater.push({ x: cx, z: cz, make }); else openHanok.push(allSteps(make()));
  }
  if (d.id === BUKCHON.district) { // the hill and its alleys
    const hill = buildBukchonHill(map.roads.filter((r) => r.d === d.id), d.offset, allExits.map(holeOf)); // (stairwells cut out of its paving)
    hill.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
    scene.add(hill);
    openHanok.push(hill);
  }
}
// Walled places (district meta "enclosure", core/enclosure.js): Gyeongbokgung
// shows its wall and gates from the street; what is inside is drawn once you
// walk in.
const enclosures = (map.meta?.districts || []).filter((d) => d.enclosure).map((d) => {
  const [x0, z0, x1, z1] = d.enclosure.box, [ox, oz] = d.offset;
  const e = new Enclosure({ id: d.id, box: [x0 + ox, z0 + oz, x1 + ox, z1 + oz], poly: d.enclosure.poly?.map(([x, z]) => [x + ox, z + oz]) });
  const hanoks = map.buildings.filter((b) => b.hanok && b.d === d.id && inEnclosure(d, b));
  const inner = map.landmarks.filter((l) => l.inner && (l.p ? l.p.every(([x, z]) => e.contains(x, z, -1)) : e.contains(l.x, l.z, -1)));
  if (hanoks.length || inner.length) e.onFirstEnter = () => {
    const out = [];
    if (hanoks.length) {
      const g = buildHanoks(hanoks);
      g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      scene.add(g);
      out.push(g);
    }
    if (inner.length) { // Jongmyo's halls, terraces, stone path and woods
      const g = buildLandmarks(inner, scene);
      const tick = landmarks.userData.tick;
      landmarks.userData.tick = (t) => { tick(t); g.userData.tick(t); };
      out.push(g);
    }
    return out;
  };
  return e;
});
const enclosureSkip = new Set([me.root, bukchonMarks?.group, ...openHanok, ...(hanbokNpcs?.list || []).map((o) => o.ch.root)].filter(Boolean));
for (const e of enclosures) {
  e.collect([landmarks, scene], enclosureSkip);
  e.adopt(storefronts.items.filter((i) => e.contains(i.group.position.x, i.group.position.z, 0.5)).map((i) => i.group));
}
if (QUARTER) { // Gyeongbokgung's halls and corridors reach its 1.75 m wall: under its top only the yards up to Geunjeongjeon's are drawn from outside (seen through Gwanghwamun)
  const e = enclosures.find((q) => q.id === 'gyeongbokgung');
  e?.tuck(landmarks.children.filter((o) => ['palacehalls', 'cloister'].includes(o.userData.landmark)), 1.6, (x, z) => z > e.box.z1 - 95);
}
// Shops, landmarks, subway entrances, stamp stands, meeting zones, the
// stream's lanterns and stones, the zoo's pens and the wall posters past the
// fog are not drawn. (The zoo alone was ~1,500 draw calls a frame from
// Bukchon, 2 km away behind the fog.)
const farCull = new FarCull([...storefronts.items.map((i) => i.group), ...subwayEntrances.flatMap((e) => e.items.map((i) => i.group)), ...stampStands.items.map((i) => i.mesh), ...zones.signs.map((i) => i.group), ...landmarks.children, ...openHanok, scene.getObjectByName('streams'), adPosters.root, ...(folkYard.props || []), bukchonMarks?.group, ...farExtras, basketball.court, hanBridges.group], () => (scene.fog ? scene.fog.far + 30 : Infinity), [landmarks], [() => naksan.group, () => northWall.group, () => namsanWalk.wallGroup, () => namsanWalk.summitGroup, () => nanji.group, () => oksu.group, () => hyeonchungwon.group, () => bukhan.group, () => mokdong.group, () => farm.group, () => seedShop.group, () => botanic.group, () => gimpo.group]); // (the hills and city walls load later: their woods and stretches are hidden past the fog too)
let bukchonWelcomed = false, wasInBukchon = null;
// Gyeongbokgung: from just outside Gwanghwamun, 'Enter' takes you into the
// front court (the fan dance and the king are on the lawns past it),
// and just inside either gate 'Leave' takes you back out.
const PALACE_SPOTS = { gate: [0, 10], inside: [0, -12], leave: [[0, -6], [2, -33]] }; // in the palace district's metres
function palaceAct(p) {
  if (!palaceAt || mode !== 'street') return null;
  const x = p.x - palaceAt[0], z = p.z - palaceAt[1], near = ([sx, sz], r) => Math.hypot(x - sx, z - sz) < r;
  if (near(PALACE_SPOTS.gate, 6)) return { key: 'palace-in', label: '🏯 ' + L(PALACE_TEXT.enter), run: () => {
    const [ix, iz] = PALACE_SPOTS.inside;
    moveMeTo(scene, palaceAt[0] + ix, palaceAt[1] + iz, Math.PI); // facing Geunjeongjeon
  } };
  if (PALACE_SPOTS.leave.some((s) => near(s, 4))) return { key: 'palace-out', label: '🚪 ' + L(PALACE_TEXT.leave), run: () => {
    const [gx, gz] = PALACE_SPOTS.gate;
    moveMeTo(scene, palaceAt[0] + gx, palaceAt[1] + gz + 3, 0); // facing the square
  } };
  return null;
}
const palaceView = createPalaceView({ cam, at: palaceAt, home: () => camZoom.street, steering: () => manualCamT > 0 }); // (game/palace-view.js: look up at the roofs)
const cheongwadaeNote = createCheongwadaeNote({ landmarks: map.landmarks, toast: (m) => shop.toast(m), text: () => t('cheongwadae.note'), busy: () => spaceBusy() }); // (game/cheongwadae-note.js: a security facility, no way in)
let anotherTower;
const prayer = createPrayer({ me, get mode() { return mode; }, get interior() { return interior; }, landmarks: map.landmarks, bubble: (text) => showBubble(myLabel, $('labels'), text, 2500), onTribute: () => hyeonchungwon.tribute() }); // (game/prayer.js: at the temples' altars and the cathedral's)
const holyWater = createHolyWater({ me, get mode() { return mode; }, get interior() { return interior; }, toast: (x) => shop.toast(x) }); // (game/holy-water.js: the cathedral's fonts by the door)
const moktak = createMoktak({ sfx, landmarks: map.landmarks }); // (game/moktak.js: the wooden fish heard in Jogyesa and Bongeunsa)
const buddhaView = createBuddhaView({ cam, landmarks: map.landmarks, home: () => camZoom.street, steering: () => manualCamT > 0 }); // (game/buddha-view.js: the whole Maitreya Buddha from its terrace)
const towerLooks = [...namsanWalk.lookUp, ...(hyeonchungwon.lookUp || []), HOME_LOOK, ...map.landmarks.filter((l) => l.type === 'tower63').map((l) => ({ x: l.x, z: l.z, ...TOWER63_LOOK }))]; // (Namsan's tower; the National Cemetery's gate and tower; the 63 tower)
// Ads up high: wall screens, the square's billboard, booked posters and photo walls (game/ad-look.js).
const adLooks = adLookSpots([...wallScreens.map((w) => ({ x: w.root.position.x, z: w.root.position.z, top: w.top })), ...(billboard ? [{ x: billboard.root.position.x, z: billboard.root.position.z, top: 8.7 }] : []), ...adPosters.looks]);
towerLooks.push(...adLooks);
const adLookHint = createAdLookHint({ toast: (m) => shop.toast(m), text: () => '👆 ' + t('adLook.hint'), busy: () => spaceBusy() });
const towerLook = createTowerLook(() => (anotherTower ||= landmarks.getObjectByName('another-tower'))?.position, buddhaView.min, () => towerLooks); // (game/tower-look.js: tilt up to Modu Tower's top, and Namsan's: game/namsan-walk.js lookUp)
let fanNoted = false, pungmulNoted = false;
function updateEnclosures(p, dt = 0) {
  farCull.update(dt, p);
  quarterFill?.update(p);
  laterHanok?.update(p);
  palaceView.tick(p, dt);
  if (mode === 'street') cheongwadaeNote.tick(p);
  if (mode === 'street') { buddhaView.tick(p, dt); towerLook.tick(cam, p, dt); adLookHint.tick(towerLook.back, dt); }
  // At the fan dance's edge: please step back a little (once each time you come up).
  if (palaceShow?.nearFan(p.x, p.z)) { if (!fanNoted && !spaceBusy()) { fanNoted = true; shop.toast('🪭 ' + L(PALACE_TEXT.back)); } }
  else if (fanNoted && Math.hypot(p.x - fanAt[0], p.z - fanAt[1]) > FAN_NOTE + 4) fanNoted = false;
  // Coming up to the pungmul troupe: what it is (once each time you come up).
  if (pungmul?.watching(p.x, p.z)) { if (!pungmulNoted && !spaceBusy()) { pungmulNoted = true; shop.toast('🥁 ' + L(PUNGMUL_TEXT.hello)); } }
  else if (pungmulNoted && !pungmul?.watching(p.x, p.z, 15)) pungmulNoted = false;
  for (const e of enclosures) if (e.update(p, camera.position.y) === 'enter') shop.toast((AREA[e.id]?.icon || '🚪') + ' ' + L(AREA[e.id]?.name || DISTRICT_NAME[e.id] || { en: e.id }));
  // Walking up into Bukchon the first time this visit: what it is, and the rules.
  const inBk = bukchonIn(p.x, p.z), entered = wasInBukchon === false && inBk;
  wasInBukchon = inBk;
  if (entered && !bukchonWelcomed && mode === 'street' && !spaceBusy()) {
    bukchonWelcomed = true;
    const w = BUKCHON.welcome;
    bukchonUi.card({ icon: '🏘️', name: w.title, text: w.text }, { sub: '🤫 ' + L(w.rules) });
    bukchonUi.view = 'welcome';
  }
}
const bukchonUi = new BukchonUI({
  root: $('bukchon-panel'), wallet,
  onMake: (kind, ci, si) => {
    const k = CRAFT[kind], entry = craftEntry(kind, ci, si), wear = craftWear(kind, ci, si);
    if (!k || (!entry && !wear)) return false;
    if (wear) { // a piece you wear (necklaces, knot bracelets): it goes to your items
      if (inventory.has(wear)) { shop.toast(L(BK_TEXT.haveIt)); return false; }
      const note = { name: BK_TEXT[kind], at: interior?.store.name };
      if (!wallet.spend(k.price, note)) { shop.toast(fmt(L(BK_TEXT.poor), { n: k.price })); return false; }
      refreshWallet();
      inventory.add(wear);
      receipts.record(wear, k.price, wallet.lastOp, note); // (so it can be resold: every item keeps its record)
      refreshItems();
      sfx.pop?.();
      clerk && say(clerk, $('labels'), ['잘 어울려요!', 'jal eoullyeoyo!', 'It suits you!']);
      shop.toast(fmt(L(BK_TEXT.madeWear), { icon: k.icon, name: L(ITEMS[wear]?.name || { en: wear }) }));
      return true;
    }
    if (bag.full) { shop.toast(L(BK_TEXT.bagFull)); return false; }
    if (!wallet.spend(k.price, { name: BK_TEXT[kind], at: interior?.store.name })) { shop.toast(fmt(L(BK_TEXT.poor), { n: k.price })); return false; }
    refreshWallet();
    bag.add(entry);
    sfx.pop?.();
    clerk && say(clerk, $('labels'), ['잘 만들었어요!', 'jal mandeureosseoyo!', 'Beautiful!']);
    shop.toast(fmt(L(BK_TEXT.made), { icon: k.icon, name: entry.name }));
    return true;
  },
});
function takeView(v) {
  me.play('wave');
  sfx.pop?.();
  const c = viewBook.take(v.n);
  if (c) {
    wallet.add(c, { name: BK_TEXT.ledger }, { r: 'view', once: 'view:' + v.n });
    refreshWallet();
    shop.toast(fmt(L(BK_TEXT.got), { n: v.n, name: L(v.name), c }));
    if (viewBook.done && BUKCHON.views.length > 1) setTimeout(() => shop.toast(L(BK_TEXT.allDone)), 1600);
  } else shop.toast(fmt(L(BK_TEXT.again), { n: v.n }));
  bukchonMarks?.taken(viewBook);
  bukchonUi.views(viewBook, v.n);
  action = STALE;
}
function readPart(part) {
  bukchonUi.card(part);
  if (partBook.read(part.id)) {
    wallet.add(EXPLORER_REWARD, { name: BK_TEXT.explorerLedger }, { r: 'view', once: 'bukchon:explorer' });
    refreshWallet();
    setTimeout(() => shop.toast(fmt(L(BK_TEXT.explorer), { c: EXPLORER_REWARD })), 500);
  }
}
function bukchonAct(p) {
  if (!bukchonAt || mode !== 'street') return null;
  const v = nearestAt(BUKCHON.views, p.x, p.z, bukchonAt, 2.4);
  if (v) return { key: 'bk-view:' + v.n, label: '📸 ' + fmt(L(BK_TEXT.photo), { name: L(v.name) }), run: () => takeView(v) };
  const oh = BUKCHON.openHouse;
  const part = nearestAt(oh.parts, p.x, p.z, bukchonAt, 2.2);
  if (part) return { key: 'bk-part:' + part.id, label: part.icon + ' ' + L(part.name), run: () => readPart(part) };
  if (nearestAt([oh.tree], p.x, p.z, bukchonAt, 3.2)) return { key: 'bk-magpie', label: oh.tree.icon + ' ' + L(oh.tree.name), run: () => bukchonUi.card(oh.tree) };
  return null;
}
const inQuietZone = (p) => !!bukchonAt && mode === 'street' && inPolygonXZ(p.x - bukchonAt[0], p.z - bukchonAt[1], BUKCHON.quiet);
let quietWas = false, shhAt = 0;
// In the Quiet Zone: walking only. Rides get parked, running turns into a walk.
function updateQuiet(p, moving) {
  const q = inQuietZone(p);
  if (q && !quietWas) shop.toast(L(BK_TEXT.quiet));
  if (q && riding && riding !== 3) { setRiding(false); shop.toast(L(BK_TEXT.noRide)); }
  if (q && moving && input.run && performance.now() - shhAt > 9000) { shhAt = performance.now(); showBubble(myLabel, $('labels'), '🤫'); shop.toast(L(BK_TEXT.shh)); }
  quietWas = q;
  return q;
}
// Jongmyo Shrine (data/jongmyo.js): the guide and the
// grandpas, the stone path's manners (the spirits' middle strip: told once),
// and the ritual dance on Jeongjeon's terrace (core/jongmyo-show.js).
const jongmyoAt = (region.districts || []).find((d) => d.id === JONGMYO.district)?.offset || null;
const jongmyoShow = jongmyoAt ? new JongmyoShow(scene, jongmyoAt, $('labels')) : null;
const jongmyoBook = new JongmyoBook();
let jmCard = 0, jmWatch = 0, jmWelcomed = false, jmWasIn = null;
function jongmyoCard(item, sub = '') {
  bukchonUi.card(item, { sub });
  bukchonUi.view = 'jm';
}
function jongmyoAct(p) {
  if (!jongmyoShow || mode !== 'street') return null;
  // Enter from in front of the stamp; leave from just inside the gate.
  const { entry } = JONGMYO, [ox, oz] = jongmyoAt;
  if (Math.hypot(p.x - ox - entry.at[0], p.z - oz - entry.at[1]) < entry.r) return { key: 'jm-enter', label: '🏛️ ' + L(JM_TEXT.enter), run: () => moveMeTo(scene, entry.inside[0] + ox, entry.inside[1] + oz, Math.PI) };
  if (Math.hypot(p.x - ox - entry.leave.at[0], p.z - oz - entry.leave.at[1]) < entry.leave.r) return { key: 'jm-leave', label: '🚪 ' + L(JM_TEXT.leave), run: () => moveMeTo(scene, entry.out[0] + ox, entry.out[1] + oz, 0) };
  if (jongmyoShow.nearGuide(p.x, p.z)) return { key: 'jm-guide', label: 'ℹ️ ' + L(JM_TEXT.ask), run: () => {
    jongmyoShow.greetGuide(p.x, p.z);
    const c = JONGMYO.guideCards[jmCard++ % JONGMYO.guideCards.length];
    jongmyoCard(c, `${(jmCard - 1) % JONGMYO.guideCards.length + 1} / ${JONGMYO.guideCards.length}`);
  } };
  const e = jongmyoShow.nearElder(p.x, p.z);
  if (e) return { key: 'jm-elder:' + e.home.x, label: '👴 ' + L(JM_TEXT.hi), run: () => jongmyoShow.greetElder(e, p.x, p.z) };
  return null;
}
// Each frame on the street: the walk through the gate, the stone path, the rite.
function updateJongmyo(p, dt) {
  if (!jongmyoAt) return;
  const x = p.x - jongmyoAt[0], z = p.z - jongmyoAt[1];
  const inside = inBox(x, z, JONGMYO.wall);
  if (inside && jmWasIn === false) { // walked in through Oedaemun
    jongmyoBook.enter();
    if (!jmWelcomed && mode === 'street' && !spaceBusy()) {
      jmWelcomed = true;
      const w = JONGMYO.welcome;
      jongmyoCard({ icon: '🏛️', name: w.title, text: w.text }, '🛤️ ' + L(w.rules));
    }
  }
  jmWasIn = inside;
  if (!inside) { jmWatch = 0; return; }
  // On the spirits' strip: you may cross or walk it (going round is a long
  // way, Yozi 2026-12-05), but the manners are shown once a visit and the
  // clean-walk coins are lost.
  if (onSamdo(x, z) === 'sindo' && jongmyoBook.step()) shop.toast(L(JM_TEXT.sindo));
  if (inBox(x, z, JONGMYO.jeongjeon.woldae)) {
    const c = jongmyoBook.arrive();
    if (c) { wallet.add(c, { name: JM_TEXT.mannersLedger }, { r: 'view', once: 'jongmyo:manners' }); refreshWallet(); me.play('bow'); shop.toast(fmt(L(JM_TEXT.manners), { c })); }
  }
  if (jongmyoShow.watching(p.x, p.z) && !jongmyoBook.rite) {
    if ((jmWatch += dt) >= RITE_WATCH) {
      const c = jongmyoBook.watched();
      if (c) { wallet.add(c, { name: JM_TEXT.riteLedger }, { r: 'view', once: 'jongmyo:rite' }); refreshWallet(); me.play('clap'); shop.toast(fmt(L(JM_TEXT.rite), { c })); }
    }
  } else jmWatch = 0;
}
// Bosingak on Jongno (data/bosingak.js): in front of the steps, ring the
// bell (the striker swings, the hum follows; people round the square hear
// it too). The first ring ever pays a little and shows what the pavilion is.
// On 1 January at 0:14 and at noon (KST) the bell keeper comes out and
// rings it 33 times, heard all along Jongno, the same moment for everyone.
const bosingakAt = (region.districts || []).find((d) => d.id === BOSINGAK.district)?.offset || null;
const bosingakShow = bosingakAt ? new BosingakShow(scene, bosingakAt, $('labels')) : null;
const BOSINGAK_KEY = 'mk.bosingak';
const BELL_MSG = 'bosingak:ring';
let bellRungAt = -1e9, ringingSeen = '';
const bellRungBefore = () => { try { return globalThis.localStorage?.getItem(BOSINGAK_KEY) === '1'; } catch { return false; } };
// Metres from where you stand to the pavilion (or to the ringing spot).
function bellDistance(p, [x, z] = BOSINGAK.at) {
  if (!bosingakAt) return Infinity;
  return Math.hypot(p.x - bosingakAt[0] - x, p.z - bosingakAt[1] - z);
}
// Someone rang it by hand: loud only round the square (BOSINGAK.hear.ring).
function hearRing(p) {
  strikeBell();
  const loud = mode === 'street' ? bellGain(bellDistance(p, BOSINGAK.ring.at), BOSINGAK.hear.ring) : 0;
  if (loud > 0) setTimeout(() => sfx.bigBell(loud), 1150); // when the log meets the bell
}
function bosingakCard() {
  bukchonUi.card(BOSINGAK_CARD);
  bukchonUi.view = 'bosingak';
}
function ringBosingak() {
  const now = performance.now() / 1000;
  if (now - bellRungAt < BOSINGAK.cooldown) { shop.toast(L(BOSINGAK_TEXT.humming)); return; }
  bellRungAt = now;
  hearRing(me.root.position);
  net.sendEmote(BELL_MSG);
  if (!bellRungBefore()) {
    try { globalThis.localStorage?.setItem(BOSINGAK_KEY, '1'); } catch { /* storage blocked */ }
    const c = BOSINGAK.firstRing;
    wallet.add(c, { name: BOSINGAK_TEXT.ledger }, { r: 'view', once: 'bosingak:bell' });
    refreshWallet();
    setTimeout(() => { shop.toast(fmt(L(BOSINGAK_TEXT.rang), { c: c.toLocaleString() })); bosingakCard(); }, 1300);
  } else setTimeout(() => shop.toast(L(BOSINGAK_TEXT.again)), 1300);
  action = STALE;
}
// Another player rang it (their emote): the striker swings for everyone in
// sight; the sound only reaches the square.
function onPeerBell(id) {
  if (!bosingakAt || safety.isBlocked(id, others.nameOf(id))) return;
  const at = others.positionOf(id);
  if (at && bellDistance(at, BOSINGAK.ring.at) > BOSINGAK.ring.r + 3) return; // not at the bell
  hearRing(me.root.position);
}
function bosingakAct(p) {
  if (!bosingakAt || mode !== 'street' || !nearBell(p.x, p.z, bosingakAt)) return null;
  return { key: 'bosingak-ring', label: '🔔 ' + L(BOSINGAK_TEXT.ring), run: ringBosingak };
}
const bosingakAboutAct = () => ({ key: 'bosingak-about', label: 'ℹ️ ' + L(BOSINGAK_TEXT.about), run: bosingakCard });
// Each frame on the street: the people on the square, and the New Year's ringings.
function updateBosingak(p, dt, w, h) {
  if (!bosingakAt) return;
  const r = newYearRinging(newYear?.ms() ?? Date.now());
  bosingakShow.update(dt, p, camera, w, h, placeLabels, r);
  if (!r || r.stroke < 0) return;
  const key = r.start + ':' + r.stroke;
  if (key === ringingSeen) return;
  const first = !ringingSeen.startsWith(r.start + ':');
  ringingSeen = key;
  strikeBell();
  bosingakShow.pull();
  const loud = mode === 'street' ? bellGain(bellDistance(p), BOSINGAK.hear.ceremony) : 0;
  if (loud > 0) setTimeout(() => sfx.bigBell(Math.max(0.15, loud)), 1150);
  if (first && loud > 0 && !spaceBusy()) shop.toast(L(new Date(r.start + 9 * 3600e3).getUTCHours() === 12 ? BOSINGAK_TEXT.noon : BOSINGAK_TEXT.newYear));
}
// Other players' wish lanterns ride on their state ("wl"); add each new one.
const wishSeen = new Map(); // remote id -> the lantern string we last saw
function updateWishes() {
  const wish = streamModels.userData.wish;
  if (!wish) return;
  const now = Date.now() / 1000;
  if (myWish && !lanternAt(streams[festStream], myWish, now)) { myWish = null; lastSent = null; }
  for (const [id, o] of others.players) {
    const str = !o.hidden && typeof o.target?.wl === 'string' ? o.target.wl : null;
    if (!str || wishSeen.get(id) === str) continue;
    wishSeen.set(id, str);
    if (safety.isBlocked(id, others.nameOf(id))) continue;
    const L1 = decodeLantern(str, streams[festStream], now);
    if (!L1 || !wish.add(L1, others.nameOf(id) || '')) continue;
    if (now - L1.t0 < 10 && camera.position.distanceTo(o.ch.root.position) < 30) showBubble(o, $('labels'), '🏮 ' + L(WISHES[L1.w]), 3500);
  }
  for (const id of wishSeen.keys()) if (!others.players.has(id)) wishSeen.delete(id);
}
const bookUi = lazyPanel(() => import('./ui/book-ui.js').then(({ BookUI }) => new BookUI({
  root: $('book-panel'),
  carrying: () => (held?.kind === 'book' ? held.book : null),
  // One library book out at a time: picking another swaps it straight away
  // (the old one goes back on the shelf, never into the bag).
  take: (id) => {
    const back = held?.kind === 'book' ? held.book : bag.list().find((e) => e.kind === 'book')?.book;
    if (back === id && held?.kind === 'book') return;
    if (held?.kind === 'book') setHeld({ kind: 'book', book: id });
    else {
      if (!handReady()) return;
      holdNew({ kind: 'book', book: id });
    }
    bag.removeKind('book');
    const old = back && back !== id ? bookById(back) : null;
    shop.toast(old ? fmt(L(BOOK_SWAP_TEXT), { name: localName(old.title, getLanguage()) }) : t('book.taken'));
  },
  putDown: () => { if (held?.kind === 'book') setHeld(null); },
  getPage: (id) => bookPages[id] | 0,
  setPage: (id, i) => { bookPages[id] = i; try { localStorage.setItem(BOOK_PAGE_KEY, JSON.stringify(bookPages)); } catch { /* storage blocked */ } },
})));
const stampBook = new StampBook();
const trailLog = new TrailLog();
const stampUi = new StampUI({ root: $('stamp-panel'), book: stampBook, stamps: () => tourStamps, trails: TRAILS, trailLog });
function refreshStampBtn() { $('stamp-btn').querySelector('span').textContent = `${L(STAMP_TEXT.open)} · ${stampBook.count(tourStamps)}/${tourStamps.length}`; $('map-panel').classList.toggle('stamps-done', stampBook.complete(tourStamps)); } // (every stamp: a gold border round the map)
$('stamp-btn').onclick = () => { $('notes-panel').hidden = true; stampUi.show(); };
refreshStampBtn();
onLanguageChange(refreshStampBtn);
// Press the stamp at a stand: the first time pays 🪙10 and opens the note.
function pressStamp(it) {
  const s = it.stamp;
  stampStands.press(it);
  missionEvent('stamp', s.id); // (Seoul Outing: "press the stamp at …", new to me or not)
  me.play('bow');
  sfx.pop?.();
  if (stampBook.stamp(s.id)) {
    const name = {};
    for (const l of ['ko', 'en', 'ja', 'zh']) name[l] = fmt(STAMP_TEXT.ledger[l], { name: s.name[l] });
    wallet.add(STAMP_REWARD, { name }, { r: 'stamp', once: 'stamp:' + s.id });
    shop.toast('🔖 ' + fmt(L(STAMP_TEXT.got), { name: L(s.name), c: STAMP_REWARD }));
    refreshStampBtn();
    // The last stamp of a course (e.g. the Joseon Royal Walk) pays its reward once.
    for (const tr of trailsWith(TRAILS, s.id)) {
      if (!trailProgress(tr, tourStamps, stampBook).done || !trailLog.finish(tr.id)) continue;
      const tname = {};
      for (const l of ['ko', 'en', 'ja', 'zh']) tname[l] = fmt(STAMP_TEXT.trailLedger[l], { name: tr.name[l] });
      wallet.add(tr.reward, { name: tname }, { r: 'trail', once: 'trail:' + tr.id });
      setTimeout(() => { shop.toast(tr.icon + ' ' + fmt(L(STAMP_TEXT.trailDone), { name: L(tr.name), c: tr.reward })); sfx.cheer?.(); }, 1400);
    }
    setTimeout(() => stampUi.show(s.id), 450);
  } else stampUi.show();
  action = STALE;
}
const dexUi = new DexUI({ root: $('dex-panel'), dex: foodDex, stores: () => storeData, localName: (n) => localName(n, getLanguage()) });
function refreshDexBtn() { $('dex-btn').querySelector('span').textContent = `${L(DEX_TEXT.title)} · ${foodDex.kinds}/${allFoods(storeData).length}`; }
$('dex-btn').onclick = () => { $('notes-panel').hidden = true; dexUi.show(); };
$('dex-btn').hidden = !FOOD_DEX_OPEN;
refreshDexBtn();
onLanguageChange(refreshDexBtn);
// Amusement park rides: pay a ticket, get carried round, hop off at the end.
// The ride-all day pass (sold at the ticket window) makes every ride free today.
let ride = null; // { kind, seat, t0, until, back: [x, z] }; the coaster adds train, view, cam
const RIDE_ICON = { carousel: '🎠', wheel: '🎡', viking: '🏴‍☠️', drop: '🗼', swing: '🎪', teacups: '☕', train: '🚂', flume: '🪵', gyro: '🌀', coaster: '🎢' };
const ridePass = () => dayPasses.has('rides');
const rideFare = (kind) => { const id = !ridePass() && rideTickets.ticketFor(kind); return ridePass() ? '🎫 ' + t('ride.onPass') : id ? '🎟️ ' + t('ride.onTicket', { n: rideTickets.left(id) }) : `🪙 ${RIDE_PRICE[kind]}`; }; // (in words: people with a ticket weren't sure it would be used)
// A ride on the pass or a ticket (true), saying what's left on the ticket.
function useRideTicket(kind) {
  const id = rideTickets.use(kind);
  if (id && id !== 'pass') { const n = rideTickets.left(id), name = t('tix.' + id); shop.toast('🎟️ ' + (n ? t('tix.used', { name, n }) : t('tix.done', { name }))); }
  return !!id;
}
let rideOp = null; // the last ride's payment on the coin ledger (a ride photo's receipt names it)
function payRide(kind) {
  rideOp = null;
  if (useRideTicket(kind)) return true;
  if (wallet.spend(RIDE_PRICE[kind], { k: 'ledger.ride' })) { rideOp = wallet.lastOp; return true; }
  shop.toast(t('ride.noCoins', { n: RIDE_PRICE[kind] }));
  return false;
}
function buyRidePass() {
  const name = DAY_PASS_TEXT.rides;
  if (ridePass()) { shop.toast('🎫 ' + fmt(L(DAY_PASS_TEXT.ridesHeld), { name: L(name) })); return; }
  if (!dayPasses.buy('rides', RIDE_PASS, wallet, { name, at: interior?.store?.name })) { shop.toast(fmt(L(DAY_PASS_TEXT.short), { name: L(name), n: RIDE_PASS })); return; }
  refreshWallet();
  sfx.cheer?.();
  shop.toast(fmt(L(DAY_PASS_TEXT.ridesPaid), { name: L(name), n: RIDE_PASS }));
  action = STALE;
}
// Modu Land's rides run on the shared clock (like the coaster), so it's
// the same ride for everyone on it. The carousel, the ship and the drop
// tower: get on while it loads, the bar comes down, off at the end. The
// wheel: step into the gondola at the bottom, ride one turn.
const rideClock = () => Date.now() / 1000;
const rideCam = createRideCam({ camera });
let ridePhoto = null; // the Jelly Flume's ride photo (game/ride-photo.js), loaded on the first ride
const parkRiders = createParkRiders($('labels'));
// Seconds until a wheel gondola is next at the deck (0: one is there now).
function wheelWait(now) {
  for (let s = 0; s < 14; s += 0.25) if (wheelDoorOpen(wheelBottom(now + s), now + s)) return s;
  return 0;
}
function parkRideAction(st) {
  const now = rideClock(), label = `${RIDE_ICON[st.kind]} ${t('ride.' + st.kind)} · ${rideFare(st.kind)}`;
  let n = 0;
  if (RIDE_CYCLE[st.kind]) { if (!canBoard(st.kind, now)) { const r = ridePhase(st.kind, now); n = Math.max(1, Math.ceil(r.next || r.left)); } }
  else if (st.kind === 'wheel' && !wheelDoorOpen(wheelBottom(now), now)) n = Math.max(1, Math.ceil(wheelWait(now)));
  if (!n) return { key: 'ride:' + st.kind, label, run: () => boardRide(st) };
  return { key: 'ride-wait:' + st.kind + ':' + n, label: '⏳ ' + t('ride.wait', { n }), run: () => shop.toast(t('ride.wait', { n })) };
}
function boardRide(st) {
  const now = rideClock();
  if (RIDE_CYCLE[st.kind] && !canBoard(st.kind, now)) return;
  const cabin = st.kind === 'wheel' ? wheelBottom(now) : -1;
  if (cabin >= 0 && !wheelDoorOpen(cabin, now)) return;
  if (!payRide(st.kind)) return;
  const seat = cabin >= 0 ? parkRiders.freeSeat('wheel', 2, cabin * 2) : parkRiders.freeSeat(st.kind, PARK_RIDES[st.kind].seats);
  ride = { kind: st.kind, seat, t0: now, until: rideUntil(st.kind, now), back: [st.x, st.z], shout: 0, phase: '', view: 'third', locked: false, op: rideOp };
  if (st.kind === 'flume' && !ridePhoto) import('./game/ride-photo.js').then((m) => { ridePhoto ||= m.createRidePhoto({ renderer, camera, renderScenes, get me() { return me; }, bag, photos, cloud, t, toast: (s) => shop.toast(s), sfx, hud: $('hud'), newId: newOpId, onPhoto: () => labelDecor() }); ridePhoto.sendReceipts(); }).catch(() => {}); // (the flume's free photo on the drop)
  const staff = interior.rideStaff?.[st.kind];
  if (staff) showBubble(staff, $('labels'), t('ride.enjoy'), 2600, 'chat npc-say');
  rideCam.reset();
  if (THRILL_RIDES.has(st.kind)) rideThrill.start(interior.scene, st.kind); // (the coaster's speed lines, wind and sounds)
  shop.toast(t(st.kind === 'wheel' ? 'ride.wheelOn' : 'ride.seated'));
  sendTimer = 0;
  missionEvent('ride');
  missionEvent('parkride');
  action = STALE;
}
function endRide() {
  if (!ride) return;
  xpPlay('ride');
  if (ride.kind === 'coaster') endCoaster();
  else {
    me.root.rotation.order = 'XYZ';
    me.root.rotation.set(0, Math.atan2(ride.back[0] - me.root.position.x, ride.back[1] - me.root.position.z), 0);
    cam.yaw = me.root.rotation.y + Math.PI;
    me.root.visible = true;
    rideCam.off();
    rideThrill.stop();
    ridePhoto?.rideEnded(); // (the flume's photo, as at a real ride's exit)
  }
  me.root.position.set(ride.back[0], 0, ride.back[1]);
  ride = null;
  sendTimer = 0;
  me.play('cheer');
  action = STALE;
}
const RIDE_GO = { viking: 'ride.barDown', carousel: 'ride.holdPole', drop: 'ride.harness', wheel: 'ride.wheelBar' };
function updateRide(dt) {
  if (!ride || !interior?.tick) return;
  if (ride.kind === 'coaster') { updateCoaster(dt); return; }
  const now = rideClock();
  const s = seatAt(ride.kind, ride.seat, now);
  me.root.position.set(s.x, s.y, s.z);
  me.root.rotation.order = 'ZYX'; // (face along the seat, then tip with the ship, or nose up the train's and the flume's slopes)
  me.root.rotation.set(s.pitch || 0, s.ry, s.roll);
  ride.pose = s;
  ridePhoto?.update(ride, s); // (the flume's camera on the drop)
  const locked = rideLocked(ride.kind, ride.seat, now);
  if (locked !== ride.locked) { // the bar comes down (or the gondola's bar shuts), or goes up again
    ride.locked = locked;
    if (locked) { shop.toast(t(RIDE_GO[ride.kind] || 'ride.go')); sfx.tock?.(0.6, 420); buzz(30); }
    action = STALE;
  }
  const ph = RIDE_CYCLE[ride.kind] ? ridePhase(ride.kind, now) : null;
  ride.top = ride.kind === 'drop' && ph.phase === 'run' && ph.s > DROP_T.climb - 0.5 && ph.s < DROP_T.hold + 0.2 ? Math.min(1, (ph.s - DROP_T.climb + 0.5) / 1.5) : 0; // (look down at the top)
  if (ride.kind === 'drop' && ph.phase === 'run' && ph.s > DROP_T.hold && ph.s < DROP_T.hold + DROP_T.fall && !ride.fell) { ride.fell = true; buzz(80); me.setMoves?.(DROP_ARMS); }
  if (ride.kind === 'drop' && ph.phase !== 'run' && ride.fell) { ride.fell = false; me.setMoves?.(null); }
  ride.shout -= dt;
  const thrill = ride.kind === 'viking' || ride.kind === 'drop' || ride.kind === 'flume' || ride.kind === 'gyro';
  const scream = ride.kind === 'viking' ? Math.abs(s.roll) > 0.85 : ride.kind === 'gyro' ? Math.abs(s.roll) > 1.2 : ride.kind === 'drop' ? ride.fell : ride.kind === 'flume' ? s.pitch > 0.4 : true; // (the flume: down the big drop; the gyro swing: up past level)
  if (locked && ride.shout <= 0 && scream) {
    ride.shout = ride.kind === 'viking' ? 3.5 : thrill ? 4 : 6;
    showBubble(myLabel, $('labels'), thrill ? '😱 꺄아아!' : ride.kind === 'wheel' ? '😍' : '🎶', 2000);
  }
  if (now >= ride.until) endRide();
}
const DROP_ARMS = () => ({ armR: [-2.9, 0.5, 0], armL: [-2.9, -0.5, 0], foreR: [-0.2, 0, 0], foreL: [-0.2, 0, 0] });

// The Cotton Candy Express (core/coaster.js): wait at the platform for a
// train to come in, get on while it boards (6 s), and you're carried round
// on the shared clock. The camera sits just behind you (or in your seat:
// the action button switches), and everything about the speed follows one
// number, k = speed / top speed: the field of view, the shake, the speed
// lines and wind (ui/coaster-fx.js), your hair, the vibration.
const coasterName = () => L(COASTER_NAME);
const coasterNow = () => Date.now() / 1000;
const coasterFx = new CoasterFx(document.body, $('labels'), sfx);
const rideThrill = createRideThrill({ camera, fx: coasterFx }); // (the swing ride and the drop tower borrow the coaster's effects)
const _cf = {}, _cm = new THREE.Matrix4(), _cx = new THREE.Vector3(), _cy = new THREE.Vector3(), _cz = new THREE.Vector3(), _cv = new THREE.Vector3(), _cu = new THREE.Vector3();
const ARMS_UP = () => ({ armR: [-2.9, 0.5, 0], armL: [-2.9, -0.5, 0], foreR: [-0.2, 0, 0], foreL: [-0.2, 0, 0], head: [-0.15, 0, 0] });
const COWER = () => ({ spine: [0.25, 0, 0], head: [0.3, 0, 0], armR: [-1.2, 0, 0], armL: [-1.2, 0, 0] });
// Seat i of train k at shared time now: the rider's frame (for me and the guests).
function coasterSeat(k, i, now, out = _cf) {
  const tr = trainAt(now, k);
  seatPose(tr.s, i, out);
  out.tr = tr;
  return out;
}
// Put a character in a seat: feet below the seat, facing along the track.
function sitOnTrack(root, f) {
  _cx.set(-f.rx, -f.ry, -f.rz); _cy.set(f.ux, f.uy, f.uz); _cz.set(f.fx, f.fy, f.fz);
  _cm.makeBasis(_cx, _cy, _cz);
  root.quaternion.setFromRotationMatrix(_cm);
  root.position.set(f.x - f.ux * 0.38, f.y - f.uy * 0.38, f.z - f.uz * 0.38); // (0.38: the sitting pose's seat height)
}
function coasterAction(p) {
  const st = interior?.stations?.coaster?.[0];
  if (!st || ride || Math.hypot(p.x - st.x, p.z - st.z) > 2.4) return null;
  const b = boarding(coasterNow());
  if (b.train >= 0 && b.left > 0.6 && takenSeats(b.train).size >= COASTER_SEATS) return { key: 'coaster-full', label: '⏳ ' + L(COASTER_TEXT.full), run: () => shop.toast(L(COASTER_TEXT.full)) };
  if (b.train >= 0 && b.left > 0.6) return { key: 'coaster-board', label: '🎢 ' + fmt(L(COASTER_TEXT.board), { name: coasterName(), fare: rideFare('coaster') }), run: () => boardCoaster() };
  const n = Math.max(1, Math.ceil(b.wait || b.left));
  return { key: 'coaster-wait:' + n, label: '⏳ ' + fmt(L(COASTER_TEXT.wait), { n }), run: () => shop.toast(fmt(L(COASTER_TEXT.wait), { n })) };
}
function boardCoaster() {
  const now = coasterNow(), b = boarding(now);
  if (b.train < 0 || b.left <= 0.3) return;
  // The first free seat from the front, so people who get on together sit
  // together (side by side, then the car behind).
  const taken = takenSeats(b.train);
  const seat = Array.from({ length: COASTER_SEATS }, (_, i) => i).find((i) => !taken.has(i));
  if (seat == null) { shop.toast(L(COASTER_TEXT.full)); return; }
  if (!payRide('coaster')) return;
  const staff = interior.coasterStaff?.[0];
  if (staff) showBubble(staff, $('labels'), L(COASTER_TEXT.enjoy), 2600, 'chat npc-say');
  ride = {
    kind: 'coaster', train: b.train, seat, until: rideEnds(now, b.train),
    back: [COASTER_OFF.x, COASTER_OFF.z], view: 'third', phase: '', fov: camera.fov, cam: null, air: false, t: 0, wind: 0,
  };
  me.root.rotation.order = 'YXZ';
  coasterFx.start(interior.scene);
  shop.toast(L(COASTER_TEXT.on));
  sfx.tock?.(0.6, 500);
  sendTimer = 0;
  missionEvent('ride');
  missionEvent('parkride'); // (Modu Land's biggest ride counts for "ride one in Modu Land" too, 2026-12-18)
  action = STALE;
}
function endCoaster() {
  coasterFx.stop();
  me.setMoves?.(null);
  me.setWind?.(0);
  me.root.visible = true;
  const f = frameAt(trainAt(coasterNow(), ride.train).s, _cf);
  me.root.quaternion.identity();
  me.root.rotation.set(0, f.yaw - Math.PI / 2, 0); // facing out of the station, back to the park
  cam.yaw = me.root.rotation.y + Math.PI;
  camera.fov = 62;
  camera.up.set(0, 1, 0);
  camera.updateProjectionMatrix();
  rideNear(camera, false); // (the near plane came in for the ride: game/ride-cam.js)
  shop.toast(L(COASTER_TEXT.back));
}
function updateCoaster(dt) {
  const now = coasterNow(), f = coasterSeat(ride.train, ride.seat, now), tr = f.tr;
  sitOnTrack(me.root, f);
  ride.pose = f;
  ride.t += dt;
  // Moments: the release at the top, the bottom of the drop, the airtime hill.
  if (tr.phase !== ride.phase) {
    if (tr.phase === 'hold') me.setMoves?.(COWER);
    if (tr.phase === 'drop') { buzz(40); showBubble(myLabel, $('labels'), '😱 꺄아아!', 2600); me.setMoves?.(ARMS_UP); }
    if (tr.phase === 'run') buzz([220]);
    if (tr.phase === 'brake') me.setMoves?.(null);
    if (tr.phase === 'unload' && ride.phase) me.play('cheer');
    ride.phase = tr.phase;
  }
  const dAir = Math.abs(((tr.s - S_AIR + LENGTH / 2) % LENGTH + LENGTH) % LENGTH - LENGTH / 2);
  if (dAir < 1.5 && !ride.air) { ride.air = true; buzz(60); }
  if (dAir > 6) ride.air = false;
  const dLoop = Math.abs(tr.s - S_LOOP_TOP); // (upside down at the loop's top)
  if (dLoop < 1.5 && !ride.flip) { ride.flip = true; buzz([40, 30, 40]); showBubble(myLabel, $('labels'), '🙃', 1600); }
  if (dLoop > 8) ride.flip = false;
  ride.wind += (tr.k01 - ride.wind) * Math.min(1, dt * 4);
  me.setWind?.(ride.wind);
  if (now >= ride.until) endRide();
}
// After the normal camera follow: the coaster's own camera.
function coasterCamera(dt) {
  const f = ride?.pose;
  if (!f) return;
  const tr = f.tr, first = ride.view === 'first';
  rideNear(camera, true); // (a friend in the next seat: their face isn't cut away)
  const fx = rideFx(tr.k01, tr.phase, rideFxSoft);
  // A little behind and above you, a beat late so the train surges ahead
  // when it speeds up (or in your seat).
  const back = first ? -0.2 : 4, up = first ? 0.72 : 2.1;
  _cv.set(f.x - f.fx * back + f.ux * up, f.y - f.fy * back + f.uy * up, f.z - f.fz * back + f.uz * up);
  if (!ride.cam) ride.cam = _cv.clone();
  ride.cam.lerp(_cv, 1 - Math.exp(-dt * (first ? 30 : 7)));
  // Shake: smooth wobble (k², so only when fast), less from your own seat.
  const sh = fx.shake * (first ? 0.45 : 1), t = ride.t;
  camera.position.set(
    ride.cam.x + sh * (Math.sin(t * 23) + 0.6 * Math.sin(t * 37.3)),
    ride.cam.y + sh * (Math.sin(t * 29.1 + 1) + 0.5 * Math.sin(t * 51)),
    ride.cam.z + sh * Math.sin(t * 19.7 + 2),
  );
  // Lean with the banked track (60%, none on the gentle setting), and at the
  // top, from your seat, look down over the edge (slowly: from behind you the
  // view stays on the track ahead, so the crest doesn't jolt it).
  // (In the loop the view turns right over with the track, even on the
  // gentle setting: leaning only part way, it would spin as you go over.)
  const loopIn = Math.max(0, Math.min(1, Math.min(tr.s - S_LOOP[0] + 4, S_LOOP[1] + 4 - tr.s) / 4));
  _cu.set(0, 1, 0).lerp(_cy.set(f.ux, f.uy, f.uz), THREE.MathUtils.lerp(rideFxSoft ? 0 : 0.6, 1, loopIn)).normalize();
  camera.up.copy(_cu);
  ride.down = (ride.down || 0) + ((first && tr.phase === 'hold' ? 3.6 : 0) - (ride.down || 0)) * Math.min(1, dt * 1.5);
  const down = ride.down;
  const ah = first ? 6 : 8, hu = first ? 0.6 : 1;
  camera.lookAt(f.x + f.fx * ah + f.ux * hu, f.y + f.fy * ah + f.uy * hu - down, f.z + f.fz * ah + f.uz * hu);
  ride.fov += (fx.fov - ride.fov) * Math.min(1, dt * 3);
  if (Math.abs(camera.fov - ride.fov) > 0.05) { camera.fov = ride.fov; camera.updateProjectionMatrix(); }
  me.root.visible = !first;
  const inTunnel = tr.s > S_TUNNEL[0] && tr.s < S_TUNNEL[1];
  coasterFx.update(dt, { fx, k: tr.k01, v: tr.v, phase: tr.phase, camera, tunnel: inTunnel });
}
// Other players on the coaster: their state says which train and seat (cs =
// train * 10 + seat + 1); the train runs on the shared clock, so they sit
// exactly where they are on their own screen, arms up in the drop.
function placeRemoteRider(ch, cs, q) {
  // (Modu Land's island: they're on the street's side, so the seat is
  // turned from the island's metres into the street's)
  const op = outdoors() ? openParks.find((o) => o.built?.coaster && (o.near || openParkHere() === o)) : null;
  if (!op && !interior?.coaster) return;
  const train = Math.floor((cs - 1) / 10), seat = (cs - 1) % 10;
  if (train >= TRAINS || seat >= COASTER_SEATS) return;
  q.cf ||= {};
  const f = coasterSeat(train, seat, coasterNow(), q.cf);
  ch.root.rotation.order = 'YXZ';
  sitOnTrack(ch.root, f);
  if (op) { const size = ch.root.scale.x; ch.root.applyMatrix4(op.toWorld); ch.root.scale.setScalar(size); } // (its own size: core/street-size.js)
  const up = f.tr.phase === 'drop' || (f.tr.phase === 'run' && f.tr.k01 > 0.55);
  if (up !== !!q.coUp) { q.coUp = up; ch.setMoves?.(up ? ARMS_UP : null); }
  ch.setWind?.(f.tr.k01);
}
// Seats taken on train k by other players (from their state).
const takenSeats = (k) => new Set([...others.players.values()].map((q) => q.target?.cs).filter((cs) => cs > 0 && Math.floor((cs - 1) / 10) === k).map((cs) => (cs - 1) % 10));
const duckUi = new DuckUI({
  root: $('duck-panel'),
  hudRoot: $('duck-hud'),
  onStart: () => startDuckRide(),
  onLeave: () => standUp(),
});
// Ttukseom drone light show (core/drone-show.js: the schedule; the park room
// turns its sky to night and flies the drones). Here: the game-wide notice
// 10 minutes before, the lift-off and photo-time notices in the park, the
// show music (only if music is on), and a camera that can look up.
const droneShow = { alerted: 0, lifted: 0, photo: 0, music: null };
const dronePark = () => { const h = hanPark(); return h?.show ? h : null; }; // (Ttukseom's, laid on the street)
// In the park while it's dark: the camera may tilt below level to look up.
const skyLook = () => (dronePark()?.show.night || 0) > 0.5 || fireworks.look || !!seated?.sky;
function updateDroneShow() {
  const s = droneShowAt();
  const showTime = !!(s?.on || fireworksAt()?.on); // (weekly titles hide meanwhile, like others' trophies)
  if (showTime !== document.body.classList.contains('show-time')) document.body.classList.toggle('show-time', showTime);
  if (s && s.t < -ALERT_SECONDS + 30 && droneShow.alerted !== s.start) { droneShow.alerted = s.start; shop.toast(L(DRONE_TEXT.soon)); }
  stampStands.showTimed(); // (the drone show's stand on its lawn)
  const show = dronePark()?.show || null;
  const t = show?.now?.t;
  if (t != null) {
    if (t >= -LIFT_SECONDS && t < -LIFT_SECONDS + 60 && droneShow.lifted !== show.now.start) {
      droneShow.lifted = show.now.start;
      shop.toast(L(DRONE_TEXT.lift));
    }
    if (show.photo && t >= show.photo[0] && t < show.photo[0] + 20 && droneShow.photo !== show.now.start) { droneShow.photo = show.now.start; shop.toast(L(DRONE_TEXT.photo)); }
  }
  const wantMusic = !!(show?.now && show.night > 0.5 && show.now.on);
  if (wantMusic && !droneShow.music && music.on && music.track.id !== 'droneshow') { droneShow.music = music.track.id; music.setTrack('droneshow'); }
  else if (!wantMusic && droneShow.music) { if (music.track.id === 'droneshow') music.setTrack(droneShow.music); droneShow.music = null; }
}

// Yeouido fireworks (core/fireworks-show.js: the schedule and the program;
// core/fireworks-sky.js: the sparks, downloaded only near Yeouido around
// show time). Here: the game-wide notice 10 minutes before, Yeouido's own
// night (weather.nightMix, only on and around the island), the sparks, the
// booms (sound travels slower than light: about 0.3 s per 100 m) and the
// notices on the lawn.
const fireworks = { alerted: 0, dusk: 0, count: 0, photo: 0, finale: 0, sky: null, loading: false, look: false, lastBoom: 0 };
// Ttukseom's drone show turns the street's sky dark too, in and around its
// park (fading out from 100 to 250 m off it), as Yeouido's fireworks do.
function droneNight(p, street) {
  const k = street ? droneShowAt()?.night || 0 : 0;
  if (!k) return 0;
  const d = hanParks.awayFrom('ttukseom-hangang', p);
  return k * Math.min(1, Math.max(0, (250 - d) / 150));
}
function updateFireworks() {
  const s = fireworksAt();
  if (s && s.t < -FIREWORKS_ALERT + 30 && fireworks.alerted !== s.start) { fireworks.alerted = s.start; shop.toast(L(FIREWORKS_TEXT.soon)); }
  // (An open-air park counts as the street: its own metres turned into the world's.)
  const op = openParkHere(), atWorld = (q) => { const [x, z] = parkWorld(op, q.x, q.z); return { x, y: q.y, z }; };
  const p = op ? atWorld(me.root.position) : me.root.position, street = mode === 'street' || !!op;
  const near = street ? nearYeouido(p.x, p.z) : 0;
  const night = s ? s.night * near : 0;
  weather.nightMix = Math.max(night, droneNight(p, street));
  weather.setShowClear(weather.nightMix > 0.05 || !!newYear?.clear); // a clear sky in front of either show, and on New Year's night
  fireworks.look = night > 0.5;
  if (!s) { if (fireworks.sky) fireworks.sky.points.visible = false; return; }
  const t = s.t, onLawn = near > 0.99;
  if (onLawn) {
    if (t >= -FIREWORKS_DUSK && t < -FIREWORKS_DUSK + 60 && fireworks.dusk !== s.start) { fireworks.dusk = s.start; shop.toast(L(FIREWORKS_TEXT.dusk)); }
    if (t >= -10 && t < -5 && fireworks.count !== s.start) { fireworks.count = s.start; shop.toast(L(FIREWORKS_TEXT.count)); }
    if (t >= FIREWORKS_PHOTO[0] && t < FIREWORKS_PHOTO[0] + 20 && fireworks.photo !== s.start) { fireworks.photo = s.start; shop.toast(L(FIREWORKS_TEXT.photo)); }
    if (t >= FIREWORKS_FINALE && t < FIREWORKS_FINALE + 20 && fireworks.finale !== s.start) { fireworks.finale = s.start; shop.toast(L(FIREWORKS_TEXT.finale)); }
  }
  // The sparks: loaded when you're within about 900 m.
  const close = street && Math.hypot(p.x + 2730, p.z - 280) < 900;
  if (close && t > -FIREWORKS_DUSK - 60 && !fireworks.sky && !fireworks.loading) {
    fireworks.loading = true;
    const phone = lowSpec || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
    import('./core/fireworks-sky.js').then((m) => { fireworks.sky = m.createFireworksSky(scene, { phone }); })
      .catch(() => { fireworks.loading = false; }); // (offline: try again later)
  }
  if (!fireworks.sky) return;
  if (!street) { fireworks.sky.points.visible = false; return; }
  const fired = fireworks.sky.update(s.start, t, Math.max(night, darkness()), op ? { fov: camera.fov, position: atWorld(camera.position) } : camera, innerHeight); // (bright from afar too when Seoul's night is real)
  // Booms: louder close by, later far away; at most a few a second.
  for (const b of fired) {
    const dist = Math.hypot(b.x - p.x, b.y, b.z - p.z);
    const loud = Math.min(1, 90 / Math.max(60, dist)) * (b.kind === 'small' || b.kind === 'fan' ? 0.5 : 1);
    const wait = Math.max(0, b.t - t) + dist / 343;
    const now = performance.now();
    if (dist > 900 || now - fireworks.lastBoom < 140) continue;
    fireworks.lastBoom = now;
    setTimeout(() => sfx.boom?.(loud, b.kind === 'willow' || b.kind === 'kamuro' || b.kind === 'peony'), wait * 1000);
  }
}

// Duck boats at the Han River parks (src/game/duck-boats.js).
// The park I'm in right now: its boats, fishing spots, kiosk and ramen
// machine (core/park.js), or null.
// Han River parks laid on the street (game/han-parks.js): no door, you stay on the street.
const hanParks = createHanParks({
  scene, landmarks: map.landmarks, decks: map.decks, roads: map.roads, store: (id) => storeData.find((s) => s.id === id), collision,
  makeNpc: (name, look) => makeNpc($('labels'), name, look), clerkName: () => t('npc.clerk'), baitSeller: () => fishBait.seller(),
  get me() { return me; }, signLang: () => (signsTranslated ? getLanguage() : null),
  night: () => 1 - (1 - darkness()) * (1 - (weather.nightMix || 0)), greet: (list, p) => greetAtStalls(p, list),
  onVisit: (store) => { missionEvent('visit', store.id); }, // (as walking into a shop does)
  onDouble: () => { if (rodOut) shop.toast('✨ ' + t('fish.doubleOn')); }, // (core/fishing.js doubleSpot; only to someone fishing: not everyone here came to fish)
  // What there is to do there (each made only when you're next to it).
  acts: {
    duck: (p) => duckBoats.boardAction(p), mart: () => martAct(),
    fish: () => ({ key: 'fish', label: '🎣 ' + t('fish.open'), run: () => openFishing() }),
    sell: () => ({ key: 'market', label: '🐟 ' + t('fish.sellOpen'), run: () => marketUi.show() }), // the park's fish buyer
    bait: () => ({ key: 'bait', label: '🪱 ' + t('bait.shop'), run: () => { const n = hanPark()?.baitNpc; if (n) { n.ch.wave(); say(n, $('labels'), fishBait.hello()); } fishBait.shop(); } }), // the bait stall
    ramen: () => ({ key: 'ramen', label: '🍜 ' + t('ramen.open'), run: () => ramenUi.show() }),
    look: (pr, store) => ({ ...lookAct(pr), run: () => { shop.store = store; shop.openProduct(pr.product); } }),
  },
});
hanParkGround.y = hanParks.groundY;
// Night food carts on the street (game/night-carts.js): Myeongdong's, out
// from sunset until morning.
const nightCarts = createNightCarts({
  scene, landmarks: map.landmarks, store: (id) => storeData.find((s) => s.id === id), collision,
  makeNpc: (name) => makeNpc($('labels'), name), signLang: () => (signsTranslated ? getLanguage() : null),
  night: () => 1 - (1 - darkness()) * (1 - (weather.nightMix || 0)), greet: (list, p) => greetAtStalls(p, list),
  look: (pr, store) => ({ ...lookAct(pr), run: () => { shop.store = store; shop.openProduct(pr.product); } }),
  onVisit: (store) => { missionEvent('visit', store.id); }, // (as walking into a shop does)
});
// The bungeoppang truck (game/bungeo-truck.js): drives up to a subway station
// some of the time in winter or in the snow; a different station each day.
const bungeoTruck = createBungeoTruck({
  scene, collision, makeNpc: (name, look) => makeNpc($('labels'), name, look), randomLook, signLang: () => (signsTranslated ? getLanguage() : null),
  night: () => 1 - (1 - darkness()) * (1 - (weather.nightMix || 0)), weather: () => weather.kind, season: () => weather.settings?.season, greet: (list, p) => greetAtStalls(p, list),
  look: (pr, store) => ({ ...lookAct(pr), run: () => { shop.store = store; shop.openProduct(pr.product); } }),
  toast: (m) => shop.toast(m), stationName: (id) => localName(subwayStations.find((st) => st.id === id)?.name, getLanguage()),
  local: (names) => L(names), outText: (station) => t('bungeo.out', { station }),
});
// The dalgona handcart beside Seongsu Square (game/dalgona-cart.js).
const dalgonaCart = createDalgonaCart({
  scene, collision, makeNpc: (name, look) => makeNpc($('labels'), name, look), randomLook, signLang: () => (signsTranslated ? getLanguage() : null),
  night: () => 1 - (1 - darkness()) * (1 - (weather.nightMix || 0)), greet: (list, p, lines) => greetAtStalls(p, list, lines), say: (o, line) => say(o, $('labels'), line),
  local: (names) => L(names), get wallet() { return wallet; }, inventory, receipts, sfx, lowSpec, handReady, hold: (h) => holdNew(h),
  wearPin: (id) => { if (!isWorn(ITEMS[id], myLook)) outfitAction(id, true); }, won: () => me.play('cheer'), refreshItems: () => refreshItems(),
});
// The Christmas markets (game/xmas-market.js): booths, a tree and a reindeer
// carousel on Gwanghwamun Square for a few weeks in December.
const xmasMarket = createXmasMarket({
  scene, collision, seats: streetSeats, makeNpc: (name, look) => makeNpc($('labels'), name, look), randomLook, signLang: () => (signsTranslated ? getLanguage() : null),
  night: () => 1 - (1 - darkness()) * (1 - (weather.nightMix || 0)), greet: (list, p) => greetAtStalls(p, list),
  look: (pr, store) => ({ ...lookAct(pr), run: () => { shop.store = store; shop.openProduct(pr.product); } }),
  toast: (m) => shop.toast(m), text: (k) => t(k), local: (names) => L(names), onVisit: (store) => { missionEvent('visit', store.id); },
  get me() { return me; }, get seated() { return seated; },
});
// Seoul Botanic Park (game/botanic-near.js): a lid and closed glass on the
// street; the garden and the greenhouse are rooms, the garden out in the weather.
const botanic = createBotanicNear({
  scene, landmarks: map.landmarks, store: (id) => storeData.find((s) => s.id === id), collision, seats: streetSeats, weather, coverScene, snow: snowUniform, darkness: () => darkness(), t,
  get interior() { return mode === 'store' ? interior : null; }, fronts: (id) => storefronts.items.filter((i) => i.store.id === id),
  enterInner: (store) => roomTips.pass(interior.store, store, () => { const front = interior.front; standUp(); return enterStore({ ...front, store, parkFront: front }); }),
  riding: () => riding, rent: (p) => tandemRent.act(p), sculpture: (l) => sculptureAct(l), // (in Seoul Forest: game/forest-park.js)
  // Out by another gate than the one I came in by: the street seen the way I walk out.
  leaveBy: (item) => roomTips.pass(interior.store, null, () => { interior.front = item; if (doorCam) doorCam.yaw = undefined; leaveStore(); }),
  backTo: (front, at) => roomTips.pass(interior.store, front.store, async () => { standUp(); if (clerk) { clerk.tag.style.display = 'none'; clerk.bubble?.remove(); clerk.bubble = null; } await enterStore(front); const d = at(interior); moveMeTo(interior.scene, d.x, d.z, d.ry); }),
});
// Seonjeongneung's visitors (game/seonjeongneung-near.js): people at the tombs and on the paths.
const royalTombs = createSeonjeongneungNear({ landmarks: map.landmarks, scene, makeNpc: (name) => makeNpc($('labels'), name) });
const hanPark = () => (mode === 'store' && interior?.hanRiver ? interior : null) || (mode === 'street' ? hanParks.here() : null); // (`hanRiver`: Modu Land is `themepark`, no shared `park` flag)
// Han River parks open to the street (stores.json "open"): the park lies on
// the bank of the world's river. It is still its own room (core/park.js, all
// its fishing, boats, stalls and seats work as before), drawn over the
// street through a camera moved into its frame, and the street drawn behind
// it while you're in it. Walking onto its lawn takes you in, walking off it
// takes you out, with no door.
const PARK_IN = { x: 25.5, z0: -4, z1: 13.5 }; // the lawn, in the park's metres (its bank is z = -4)
const PARK_OUT = { x: 26.2, z1: 14.2 }; // (a little wider, so you don't flicker in and out on the edge)
const PARK_NEAR = 220; // drawn (and built) within this many metres
const PARK_STAFF = 80; // its sellers and duck boats drawn within this many metres
const openParks = storefronts.items.filter((i) => i.open).map((item) => {
  const { at: [ox, oz], ry, k = 1 } = item.store.open; // (k: its size against the street's, ?scale=quarter)
  // Its lawn in the same green as the street's grass around it (just behind
  // it, or beside it), so the park reads as one with the riverside, not a patch.
  const around = [[0, 15.5], [0, 18], [0, 21], [-28, 6], [28, 6]].map(([x, z]) => [ox + x * Math.cos(ry) + z * Math.sin(ry), oz - x * Math.sin(ry) + z * Math.cos(ry)]);
  const grass = around.map(([x, z]) => map.areas.find((a) => (a.k === 'park' || a.k === 'grass') && pointInPoly(x, z, a.p))).find(Boolean);
  if (grass) item.store.open.grass = COLORS[grass.k];
  const toWorld = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(k, k, k)).setPosition(ox, 0, oz);
  // (a park with its own shore, like Modu Land's island, says where its
  // edge is: `lawn` to walk in, the wider `out` to walk off)
  const { lawn = null, out = null } = item.store.open;
  return { item, ox, oz, ry, k, cos: Math.cos(ry) * k, sin: Math.sin(ry) * k, toWorld, toLocal: toWorld.clone().invert(), built: null, near: false, lawn, out };
});
const parkLocal = (o, x, z) => { const dx = (x - o.ox) / (o.k * o.k), dz = (z - o.oz) / (o.k * o.k); return [dx * o.cos - dz * o.sin, dx * o.sin + dz * o.cos]; };
function parkWorld(o, x, z) { return [o.ox + x * o.cos + z * o.sin, o.oz - x * o.sin + z * o.cos]; }
const openParkHere = () => (mode === 'store' && interior?.store?.open ? openParks.find((o) => o.item.store === interior.store) : null);
// Where I am in the street's metres (in an open park: its spot turned into
// the world's), for the network and everyone else on the street.
function myWorldSpot() {
  const op = openParkHere(), p = me.root.position;
  return op ? parkWorld(op, p.x, p.z) : [p.x, p.z];
}
// A spot in the room I'm in, in the street's metres (where others are).
const peerSpot = (x, z) => { const op = openParkHere(); return op ? parkWorld(op, x, z) : [x, z]; };
// The camera as the street sees it (in an open park: moved into the world's frame).
const streetCam = () => { const op = openParkHere(); if (!op) return camera; camera.updateMatrixWorld(); return viewThrough(op.toWorld); };
// The kiosk clerk and the stall sellers are there before you walk in, so
// the park looks alive from the street (enterStore keeps these).
function staffOpenPark(built) {
  if (built.clerk && !built.clerkNpc) {
    built.clerkNpc = makeNpc($('labels'), t('npc.clerk'));
    built.clerkNpc.ch.root.position.set(built.clerk.x, built.clerk.y || 0, built.clerk.z);
    built.clerkNpc.ch.root.rotation.y = built.clerk.ry;
    built.scene.add(built.clerkNpc.ch.root);
  }
  if (built.vendors?.length && !built.vendorNpcs) {
    built.vendorNpcs = built.vendors.map((v) => {
      const o = makeNpc($('labels'), '');
      o.tag.style.visibility = 'hidden';
      o.ch.root.position.set(v.x, 0, v.z);
      o.ch.root.rotation.y = v.ry;
      built.scene.add(o.ch.root);
      return o;
    });
  }
  for (const o of [built.clerkNpc, ...(built.vendorNpcs || [])]) if (o) { o.tag.style.display = 'none'; if (o.bubble) o.bubble.style.display = 'none'; }
}
// Its room, built the first time it's near (or you arrive by taxi or map).
function openParkRoom(o) {
  if (!o.built && !interiorLoaded()) { warmInterior(); return null; } // (the rooms' code first: game/interior-loader.js)
  if (!o.built && interiorLoaded().needsPark(o.item.store)) { // (Modu Land's island: the park's code comes when it's first near)
    if (!domeLoading) {
      domeLoading = true;
      import('./core/themepark.js').then((m) => { interiorLoaded().setParkBuilder(m.buildThemePark); domeLoading = false; }).catch((e) => { domeLoading = false; console.warn('park', e); });
    }
    return null;
  }
  if (!o.built) {
    o.built = roomFor(o.item.store);
    o.built.scene.fog = scene.fog; // (the street's: the far side of the lawn hazes the same)
    staffOpenPark(o.built);
    parkTickets.spawn(o.built); // (Modu Land's ticket guide: there as you cross the bridge)
  }
  return o.built;
}
// Its lights follow the street's (weather, dusk).
const parkNight = () => 1 - (1 - darkness()) * (1 - (weather.nightMix || 0));
function lightOpenPark(built) {
  const L3 = built.lights;
  if (!L3) return;
  L3.hemi.intensity = hemi.intensity; L3.hemi.color.copy(hemi.color); L3.hemi.groundColor.copy(hemi.groundColor);
  L3.ambient.intensity = ambient.intensity; L3.ambient.color.copy(ambient.color);
  L3.sun.intensity = sun.intensity; L3.sun.color.copy(sun.color);
}
function freeParkSpot(col, x, z) {
  if (!col.blocked(x, z, PLAYER_R + 0.05)) return [x, z];
  for (let r = 0.25; r <= 3; r += 0.25) {
    for (let a = 0; a < 16; a++) {
      const g = (a / 16) * Math.PI * 2, px = x + Math.cos(g) * r, pz = z + Math.sin(g) * r;
      if (!col.blocked(px, pz, PLAYER_R + 0.05)) return [px, pz];
    }
  }
  return [x, z];
}
function updateOpenParks(dt) {
  if (!openParks.length) return;
  const p = me.root.position;
  const here = openParkHere();
  if (here) {
    lightOpenPark(openParkRoom(here));
    here.built.setNight?.(parkNight()); // (Modu Land's castle gate lights up)
    for (const n of [here.built.clerkNpc, here.built.ticketGuide, ...(here.built.vendorNpcs || []), ...(here.built.riderNpcs || [])]) if (n) n.ch.root.visible = true;
    for (const b of here.built.ducks || []) b.g.visible = true;
    const [wx, wz] = parkWorld(here, p.x, p.z);
    weather.update(dt, wx, wz); // (rain, snow and dusk carry on over the park)
    net.update?.(wx, wz); // (the street's area cells, as on the street)
    sun.position.set(wx, 0, wz).add(weather.sunset.offset); // (low in the west at sunset)
    sun.target.position.set(wx, 0, wz);
    const off = here.out ? !pointInPoly(p.x, p.z, here.out) : Math.abs(p.x) > PARK_OUT.x || p.z > PARK_OUT.z1;
    if (seated == null && !ride && off) leaveStore(true);
    return;
  }
  if (mode !== 'street') return;
  // (in a taxi out of the park you are still standing on its lawn until the
  // ride ends: don't walk back in)
  const inCab = taxi.inCab();
  for (const o of openParks) {
    const d = Math.hypot(p.x - o.ox, p.z - o.oz);
    o.near = d < PARK_NEAR;
    if (!o.near) continue;
    if (!openParkRoom(o)) continue; // (its code is still coming)
    lightOpenPark(o.built);
    o.built.setNight?.(parkNight());
    o.built.tick?.(dt, null);
    // The sellers (about 20 meshes each) only from close by: from further
    // off the stalls and the kiosk read as busy enough.
    const close = d < PARK_STAFF;
    for (const n of [o.built.clerkNpc, o.built.ticketGuide, ...(o.built.vendorNpcs || [])]) if (n) { n.ch.root.visible = close; if (close) n.ch.animate(dt, 0); }
    if (close && o.built.rides?.length) parkRiders.tick(parkRiders.spawn(o.built)); // (Modu Land's island: the guests on its rides)
    for (const n of o.built.riderNpcs || []) n.ch.root.visible = close;
    for (const b of o.built.ducks || []) b.g.visible = close; // (the duck boats too: 15 pieces each)
    const [lx, lz] = parkLocal(o, p.x, p.z);
    const onLawn = o.lawn ? pointInPoly(lx, lz, o.lawn) : Math.abs(lx) < PARK_IN.x && lz > PARK_IN.z0 && lz < PARK_IN.z1;
    if (onLawn && !subway.metro && !inCab && !sky.busy && !heli.busy) { // (flying over it: not until we land)
      // (the street has no trees or bushes where the park has some: step in
      // beside one, never into it, or you'd be stuck there)
      const [fx, fz] = freeParkSpot(o.built.collision, lx, lz);
      enterStore(o.item, { x: fx, z: fz, ry: me.root.rotation.y - o.ry, yaw: cam.yaw - o.ry, camVia: o.toLocal });
      return;
    }
  }
}
// Drawing: the street, then any open park near it over the top (sharing the
// depth, so buildings and trees hide what's behind them either way).
const parkCam = new THREE.PerspectiveCamera();
parkCam.matrixWorldAutoUpdate = false;
// (into a park at its own size the eye's matrix takes the scale; out of one it
// leaves it, so the street is always seen in its own metres: same fog, same reach)
function viewThrough(m, from = camera.matrixWorld) {
  parkCam.projectionMatrix.copy(camera.projectionMatrix);
  parkCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  parkCam.matrixWorld.multiplyMatrices(m, from);
  if (m.elements[5] < 1) { parkCam.matrixWorld.decompose(parkCam.position, parkCam.quaternion, parkCam.scale); parkCam.matrixWorld.compose(parkCam.position, parkCam.quaternion, parkCam.scale.set(1, 1, 1)); }
  parkCam.matrixWorldInverse.copy(parkCam.matrixWorld).invert();
  parkCam.matrixWorld.decompose(parkCam.position, parkCam.quaternion, parkCam.scale); // (name tags measure how far they are from the camera's position)
  return parkCam;
}
renderer.info.autoReset = false; // (one frame can be two passes: renderScenes resets it)
function renderScenes() {
  renderer.info.reset();
  if (namsanCable.view) { namsanCable.view.render(renderer); return; } // (in the cable car: the view from its cabin, not the street)
  const here = openParkHere();
  camera.updateMatrixWorld();
  if (here) {
    renderer.render(scene, viewThrough(here.toWorld)); // the street round the park
    renderer.autoClear = false;
    renderer.render(activeScene, here.k === 1 ? camera : viewThrough(here.toLocal, parkCam.matrixWorld.clone())); // (both seen from the one eye)
    renderer.autoClear = true;
    return;
  }
  renderer.render(activeScene, camera);
  if (mode !== 'street') return;
  for (const o of openParks) {
    if (!o.near || !o.built) continue;
    renderer.autoClear = false;
    renderer.render(o.built.scene, viewThrough(o.toLocal));
    renderer.autoClear = true;
  }
}

const duckBoats = createDuckBoats({
  park: hanPark, get seated() { return seated; }, get me() { return me; }, get cam() { return cam; },
  get others() { return others; }, input, moveRef, shop, sfx, duckUi, sitDown: (s) => sitDown(s), standUp: () => standUp(), clearAction: () => { action = STALE; },
  // Someone on the street seen from the open park I'm in: in its metres, or null when they're not by it.
  peerLocal: (r) => {
    const op = openParkHere();
    if (!op) return { x: r.position.x, z: r.position.z, ry: r.rotation.y };
    const [x, z] = parkLocal(op, r.position.x, r.position.z);
    return Math.abs(x) < 80 && z > -120 && z < 40 ? { x, z, ry: r.rotation.y - op.ry } : null;
  },
});
const { boardDuck, startDuckRide, updateDucks } = duckBoats;
// Seoul Dal, the balloon in Yeouido Park (game/seoul-dal-near.js loads
// game/seoul-dal.js when you come near it).
const seoulDal = createSeoulDalNear({
  landmarks: map.landmarks, scene, weather, get me() { return me; }, get mode() { return mode; }, get cam() { return cam; }, get riding() { return riding; },
  others, myId, wallet, shop, t, missionEvent, resend: () => { sendTimer = 0; }, clearAction: () => { action = STALE; },
  move: () => input.move, moveYaw: () => moveRef.yaw, // (walking round the gondola)
  // The stamp tour's Seoul Dal stamp, pressed in the gondola at the top.
  stamp: () => { const s = tourStamps.find((q) => q.id === 'seoul-dal'); return s && { got: stampBook.has(s.id), name: L(s.name), press: () => pressStamp({ stamp: s }) }; },
});
// The Han River Boat Taxi between the real Han River Bus piers (game/boat-taxi-near.js
// loads game/boat-taxi.js near a pier).
const boatTaxi = createBoatTaxiNear({
  data: map.boatTaxi, scene, cam, camera, fx: coasterFx, myId, get me() { return me; }, get mode() { return mode; }, get riding() { return riding; },
  others, wallet, shop, hud: $('hud'), missionEvent, resend: () => { sendTimer = 0; }, clearAction: () => { action = STALE; },
});

// Banpo Bridge's rainbow fountain show (game/rainbow-fountain.js).
const rainbowFountain = createRainbowFountain({
  landmarks: map.landmarks, scene, weather, music, phone: () => lowSpec,
  toast: (s) => shop.toast(s),
  worldPos: () => {
    const p = me.root.position, here = openParkHere();
    return mode === 'street' ? [p.x, p.z] : here ? parkWorld(here, p.x, p.z) : null;
  },
});

// Delivery runs from the tteokbokki stall. (game/delivery.js)
const deliveryGame = createDelivery({
  get interior() { return interior; }, get me() { return me; }, get mode() { return mode; }, $, leaveStore,
  missionEvent, roadGraph, setGuide, career, refreshWallet, shop, soundFiles, storefronts,
});
const { deliveryArrived, startDelivery, updateDelivery } = deliveryGame;
// Beauty shops (core/beauty.js): sit in front of the big mirror (salon,
// lens shop, lip shop) or lie on a clinic bed, try options on, pay coins to
// keep them. A clinic sends you through surgery first.
const beautyUi = new BeautyUI({
  root: $('beauty-panel'),
  onPreview: (look) => setLook(beautyUi.kind === 'salon' ? { ...look, head: null } : look), // salon: hat off to see the hair
  onSave: (look, cost) => {
    if (beauty.surgery || beauty.haircut) return false; // one at a time: no paying twice
    if (cost && !wallet.spend(cost)) { shop.toast(t('pet.noCoins', { n: cost - wallet.coins })); return false; }
    if (cost && isClinic(beautyUi.kind) && interior?.stations?.surgery) { setLook(myLook); endBeautyCam(); startSurgery(look); return true; }
    if (cost && beautyUi.kind === 'salon' && seated?.mirrorZ != null && (look.hairStyle !== myLook.hairStyle || look.dye !== myLook.dye)) { setLook(myLook); startHaircut(look); return true; }
    keepLook(look);
    endBeautyCam();
    me.play('cheer');
    return true;
  },
  onCancel: () => { setLook(myLook); endBeautyCam(); },
  onBuyStick: (kind, shade, coins) => !beauty.surgery && !beauty.haircut && lipstick.buy(kind, shade, coins),
});
// Beauty shops: mirror close-up, haircut, surgery (src/game/beauty.js).
const beauty = createBeauty({
  get me() { return me; }, get cam() { return cam; }, get camera() { return camera; }, get interior() { return interior; },
  get clerk() { return clerk; }, get shop() { return shop; }, get sfx() { return sfx; }, get beautyUi() { return beautyUi; },
  get seated() { return seated; }, set seated(v) { seated = v; },
  get myLook() { return myLook; }, set myLook(v) { myLook = v; },
  setLook, resendState: () => { lastSent = null; },
});
const { keepLook, openBeauty, endBeautyCam, startSurgery, updateSurgery, surgeryView, startHaircut, updateHaircut, finishHaircut } = beauty;
// Within r metres of a spot ({ x, z }) that may be missing.
const nearSpot = (q, p, r) => !!q && Math.hypot(p.x - q.x, p.z - q.z) < r;
const nearFishing = (p) => hanPark()?.fishing?.some((f) => Math.hypot(p.x - f.x, p.z - f.z) < 1.8);
let fishCam = null; // the camera before fishing, put back after
function openFishing() {
  const ry = hanPark()?.frame?.ry || 0; // (a park laid on the street: its river is where its frame says)
  me.root.rotation.y = Math.PI + ry; // face the river (north); the camera stays where the player has it
  fishCam = { pitch: cam.pitch, dist: cam.dist };
  fishingUi.show();
}
function openMarket() {
  if (!clerk) return;
  clerk.ch.wave();
  marketUi.show();
}
function openOrder() {
  if (!interior?.store || !clerk) return;
  clerk.ch.wave();
  orderUi.show(interior.store);
}
// The server wants 5 s between ads (wallet_settings.ad_gap_sec) and the ad is
// 3 s, so the button rests a moment after one.
let adCoolUntil = 0;
const ownAd = demoAd($('ad-overlay'), $('ad-count'), $('ad-close'));
let promoAt = Math.floor(Math.random() * PROMOS.length);
const showAd = rewardedShow(config.rewardedAd, (seconds) => { // a different place each time
  const pr = PROMOS[promoAt++ % PROMOS.length];
  $('ad-scene').src = BASE + pr.img;
  $('ad-scene').hidden = false;
  $('ad-place').textContent = t('promo.' + pr.id);
  return ownAd(seconds);
});
function refreshWallet() {
  $('coin-count').textContent = won(wallet.coins);
  $('wallet-coins').textContent = won(wallet.coins);
  $('ad-label').textContent = t('wallet.watch', { n: config.rewardedAd.reward });
  const left = wallet.adsLeft();
  $('ad-left').textContent = t('wallet.left', { n: left });
  $('ad-btn').disabled = left <= 0 || Date.now() < adCoolUntil;
}
wallet.onChange(refreshWallet);
wallet.onChange(checkLowCoins);
lastCoins = wallet.coins;
onLanguageChange(refreshWallet);
refreshWallet();
function refreshCloud() {
  const label = t(cloud.status === 'cloud' ? (cloud.guest ? 'cloud.guest' : 'cloud.account') : cloud.status === 'error' ? 'cloud.error' : 'cloud.local');
  $('cloud-label').textContent = !cloud.guest && cloud.email ? `${label} · ${cloud.email}` : label;
  // A guest can link Google (keeps this save) or sign in to an older account.
  $('cloud-actions').hidden = !(cloud.status === 'cloud' && cloud.guest);
}
const googleFail = (err) => err && shop.toast(t(err === 'taken' ? 'cloud.taken' : 'cloud.notReady'));
// Settings: Google's own button links this guest; after "I already have an
// account" the same button signs in to that account instead.
let settingsGoogleMode = 'link';
let settingsGis = false;
const renderSettingsGoogle = () => cloud.renderGoogleButton($('google-link-gis'), () => settingsGoogleMode, { locale: gisLocale(), onError: googleFail })
  .then((ok) => { settingsGis = ok; $('google-link').hidden = ok; });
$('google-link').onclick = async () => googleFail(await cloud.linkGoogle());
$('google-signin').onclick = async () => {
  if (!confirm(t('cloud.signinConfirm'))) return;
  if (settingsGis) { settingsGoogleMode = 'signin'; shop.toast(t('cloud.tapGoogle')); return; }
  googleFail(await cloud.signInGoogle());
};
if (cloud.status === 'cloud' && cloud.guest) renderSettingsGoogle();
onLanguageChange(() => { if (settingsGis) renderSettingsGoogle(); });
cloud.onChange(refreshCloud);
refreshCloud();
// Add to Home Screen: settings row, guide sheet and a one-off nudge on phones.
initInstall({ $, t, onLanguageChange, isTouch: input.isTouch, cloud, toast: (m) => shop.toast(m) });
onLanguageChange(refreshCloud);
// Bank and stock balances under the cash, asked each time (game/wallet-assets.js, loaded on first open).
const walletAssets = lazyPanel(() => import('./game/wallet-assets.js').then(({ createWalletAssets }) => createWalletAssets({ $, cloud, wallet })));
$('coin-btn').onclick = () => { $('wallet-panel').hidden = false; refreshWallet(); refreshItems(); walletAssets.refresh(); };
// Clothes live in the bag's Wardrobe tab (a grid, see BagUI's closet); everything
// else (pets, ...) in the bag's collection.
const isClothes = (id) => !!(ITEMS[id]?.wear || ITEMS[id]?.tee);
function refreshItems() {
  const list = inventory.list();
  const own = list.filter((id) => !isClothes(id) && ITEMS[id]?.pet); // only the pets (Yozi 2026-11-17: nothing else needs looking at there)
  itemEl('wallet-items-title').hidden = !own.length;
  itemEl('wallet-items').replaceChildren(...own.map(itemRow));
}
function itemRow(id) {
  {
    const row = document.createElement('div');
    row.className = 'item-row';
    const it = ITEMS[id];
    const b = document.createElement('strong');
    const own = it.pet && customPetName(id);
    // "Shiba · Kongtteok" → "Shiba · <your name>"
    b.textContent = `${it.emoji} ${own ? localName(it.name, getLanguage()).split(' · ')[0] + ' · ' + own : localName(it.name, getLanguage())}`;
    const d = document.createElement('small');
    d.textContent = localName(it.desc, getLanguage());
    row.append(b, d);
    if (it.pet) { // walk this pet, or leave it at home
      const walking = petCare.pet?.id === id;
      const w = document.createElement('button');
      w.className = 'chip item-walk' + (walking ? ' on' : '');
      w.textContent = walking ? '🏠 ' + t('pet.home') : '🐾 ' + t('pet.walk');
      w.onclick = () => setPet(walking ? null : id);
      const nb = document.createElement('button');
      nb.className = 'chip item-walk';
      nb.textContent = '✏️ ' + L(PET_NAME_TEXT.rename);
      nb.onclick = () => {
        const form = document.createElement('form');
        form.className = 'pet-name-form';
        const inp = document.createElement('input');
        inp.maxLength = PET_NAME_MAX;
        inp.placeholder = L(PET_NAME_TEXT.placeholder);
        inp.value = customPetName(id) || it.pet.name;
        inp.addEventListener('keydown', (e) => e.stopPropagation()); // don't walk while typing
        const ok = document.createElement('button');
        ok.className = 'chip';
        ok.textContent = L(PET_NAME_TEXT.save);
        form.append(inp, ok);
        form.onsubmit = (e) => {
          e.preventDefault();
          const n = setPetName(id, inp.value);
          shop.toast(fmt(L(PET_NAME_TEXT.named), { name: n || it.pet.name }));
          refreshItems();
        };
        nb.replaceWith(form);
        inp.focus();
        inp.select();
      };
      const btns = document.createElement('div');
      btns.className = 'item-btns';
      btns.append(w, nb);
      row.append(btns);
    }
    return row;
  }
}
// Bring back the pet I was walking last time.
petCare.restorePet();
$('wallet-close').onclick = () => { $('wallet-panel').hidden = true; };
// Notebook: the place stamps, food book and fish book live behind their own
// HUD button so people find them (they used to hide inside the wallet).
$('notes-btn').onclick = () => { const p = $('notes-panel'); p.hidden = !p.hidden; if (!p.hidden) { $('wallet-panel').hidden = true; escapeBook.offer($('escbook-btn')); } };
$('notes-close').onclick = () => { $('notes-panel').hidden = true; };
// The game guide (❓ › 📖). (game/help-book.js)
const helpBook = createHelpBook({ $ });
// Budget book. (ui/ledger-ui.js)
createLedger({ $, wallet });
// Travel money, once: enough to explore without working part-time first,
// with a word to spend it wisely. Players from before it get it too.
// Friend invites (supabase/025_referrals.sql): thank a new player whose
// friend was paid, and tell me when friends joined with my name (now and
// every 10 minutes while playing).
walletReady.then(async () => {
  if (!referralSent && wallet.server && (await retryPending({ cloud, storage: localStorage })) === 'ok') referralSent = true;
  if (referralSent) setTimeout(() => shop.toast(t('referral.sent')), 4000);
  const news = async () => {
    if (!wallet.server || document.hidden) return;
    const r = await cloud.referralNews();
    if (!r?.items.length) return;
    r.items.forEach((it, i) => {
      wallet.credited(it.n, r, { k: 'ledger.referral', v: { name: it.name || '?' } });
      setTimeout(() => shop.toast(t('referral.got', { name: it.name || '?', n: won(it.n) })), 1500 + i * 3500);
    });
    refreshWallet();
  };
  news();
  setInterval(news, 10 * 60 * 1000);
  // After 15 minutes of play in all, once: a link to invite friends (game/share-invite.js).
  createShareInvite({
    $, t, toast: (m) => shop.toast(m), name: () => identity.name,
    playing: () => !document.hidden && !tabParked && !!me?.root,
    busy: () => !!interior || spaceBusy() || !!document.querySelector('.overlay:not([hidden])'),
  });
  // Seoul Bank: money other players sent me (game/bank.js).
  bankGame.checkNews();
  setInterval(bankGame.checkNews, 3 * 60 * 1000);
});
walletReady.then(() => {
  const gift = wallet.welcome();
  if (gift) {
    refreshWallet();
    $('welcome-coins').textContent = won(gift);
    const body = () => { $('welcome-body').textContent = t('welcome.body', { n: gift.toLocaleString() }); };
    body();
    onLanguageChange(body);
    $('welcome-panel').hidden = false;
    $('welcome-close').onclick = () => { $('welcome-panel').hidden = true; };
  }
});
$('ad-btn').onclick = async () => {
  $('ad-btn').disabled = true;
  const music0 = music.on;
  if (music0) music.setOn(false); // a real ad has its own sound
  const n = await wallet.watchAd(showAd);
  if (n) { adCoolUntil = Date.now() + 2500; setTimeout(refreshWallet, 2600); }
  if (n) playCounts.ad(); // retention counts (core/sessions.js)
  if (music0) music.setOn(true);
  refreshWallet();
  if (n) shop.toast(t('wallet.earned', { n }));
  // moduseoul.com/?adtest: say whether Google's ad or the game's own ran.
  if (new URLSearchParams(location.search).has('adtest') && showAd.last) {
    const l = showAd.last;
    shop.toast(`Google ad: ${l.google}${l.why ? ` (${l.why})` : ''}${l.demo ? ' → demo shown' : ''}`);
  }
};

// Daily check-in and today's three missions. (game/daily.js)
const dailyGame = createDaily({
  get daily() { return daily; }, set daily(v) { daily = v; }, $, npcs, storefronts, wallet, level: () => storyLevel, // (단골 부탁 from Lv 45)
});
const { renderDaily, syncFromServer: syncDaily } = dailyGame;
// Square missions: what the guide can check on the spot, the HUD chip, and
// talking to the guide (take an errand, see it again, or report back).
// A function declaration (not a const): setHeld() runs during startup,
// before this line, when a held item is restored.
function questCtx() { return { held: held?.kind || null, pet: !!petCare.pet }; }
function questText(q) {
  const store = q.target ? storefronts.items.find((i) => i.store.id === q.target)?.store : null;
  const st = q.starter != null && STARTER[q.starter];
  const step = q.kind === 'trip' && tripOf(q)[q.stage | 0]?.step;
  if (step && TRIP_TEXT[step]) return L(TRIP_TEXT[step]);
  const tipKey = ROUTE_TIP[q.route] || st?.tip;
  if (st && st.kind === q.kind && STARTER_TEXT[tipKey]) return fmt(L(STARTER_TEXT[tipKey].text), { store: store ? localName(store.name, getLanguage()) : '' });
  return t('quest.' + q.kind, { store: store ? localName(store.name, getLanguage()) : '', n: q.n, need: q.need });
}
// Where an errand happens (for the 🧭 button next to the chip): its shop,
// or the square guide once it is done. Null: no one place (talk, taxi).
function questPlace(q, ready) {
  // Done: report to the nearest guide (the square, or any Information Center).
  if (ready) { const here = myPlace(); return nearestGuidePlace(here.x, here.z); }
  if (q.kind === 'dance' || q.kind === 'highfive') return squareNpc ? { kind: 'npc-guide', id: 'square-guide', x: squareNpc.ch.root.position.x, z: squareNpc.ch.root.position.z, label: t('quest.guide') } : null;
  if (q.kind === 'trip') return tripPlace(tripOf(q)[q.stage | 0]?.step);
  const target = q.target || (q.kind === 'coffee' ? 'meta-coffee' : null);
  const it = target && storefronts.get(target);
  return it ? { kind: 'store', id: it.store.id, x: (it.go || it.door).x, z: (it.go || it.door).z, label: localName(it.store.name, getLanguage()) } : null;
}
function refreshQuestChip() {
  if (!questChipReady) return; // (drawn once at the end of setting up, below)
  const q = quests.active;
  $('quest-bar').hidden = !q;
  // The same errand in the 📅 "to do today" window, with its 🧭 (Yozi 2026-12-20: one window).
  const box = $('daily-errand'), go = box.lastElementChild;
  box.firstElementChild.textContent = q ? (quests.ready(questCtx()) ? '🎁 ' + t('quest.goBackShort') + ' ' : '') + questText(q) : quests.left ? t('daily.errandNone', { n: quests.left }) : t('daily.errandDone');
  go.hidden = !q && !quests.left;
  go.textContent = '🧭 ' + t('mission.go');
  go.onclick = () => {
    $('daily-panel').hidden = true;
    if (quests.active) { $('quest-go').onclick(); return; }
    if (interior) leaveStore();
    if (squareNpc) setGuide({ kind: 'npc-guide', id: 'square-guide', x: squareNpc.ch.root.position.x, z: squareNpc.ch.root.position.z, label: t('quest.guide') });
  };
  if (!q) return;
  const ready = quests.ready(questCtx());
  const place = questPlace(q, ready);
  $('quest-go').hidden = !place;
  $('quest-go').textContent = '🧭 ' + t('mission.go');
  const count = q.need > 1 ? ` (${Math.min(q.n, q.need)}/${q.need})` : '';
  // Folded: just the icon (and the count); tap the chip to unfold or fold it.
  $('quest-chip').classList.toggle('folded', questFolded);
  $('quest-chip').textContent = questFolded
    ? (ready ? '🎁' : '📜') + count + ' ▸'
    : (ready ? '🎁 ' + t('quest.goBackShort') : '📜 ') + ' ' + questText(q) + count + ' ◂';
}
// npc: the square guide, or an Information Center's game guide (who hands
// out errands in their own district: no dance on the square, no coffee).
function talkToGuide(npc = squareNpc) {
  const atSquare = npc === squareNpc, here = interior;
  const visible = () => (atSquare ? mode === 'street' : interior === here);
  npc.ch.wave();
  // Today's people leave their pay with the square guide (game/today-people.js): handed over first.
  const due = atSquare && todayPeople?.collect();
  if (due?.n) {
    me.play('cheer');
    say(npc, $('labels'), ['맡아 둔 보상이에요!', 'mata dun bosang-ieyo!', todayPeople.collectText(due)]);
    shop.toast(todayPeople.collectText(due));
    refreshQuestChip();
    return;
  }
  const q = quests.active;
  if (q && quests.ready(questCtx())) {
    const starterQuest = q.starter != null;
    const coins = quests.claim(questCtx());
    if (!starterQuest) playCounts.quest(); // retention counts: a mission beyond the first path
    if (q.kind === 'coffee') setHeld(null); // the guide takes the coffee
    // Busy square bonus: +1 for everyone else standing around the guide.
    const g = npc.ch.root.position; // (only counted on the square: others' spots are street spots)
    const crowd = !atSquare ? 0 : crowdBonus([...others.players.values()].filter((o) => !o.hidden && Math.hypot(o.ch.root.position.x - g.x, o.ch.root.position.z - g.z) < 8).length);
    wallet.add(coins + crowd, { k: 'ledger.quest' }, starterQuest ? { r: 'quest', once: 'starter:' + q.starter } : { r: 'quest' });
    me.play('cheer');
    say(npc, $('labels'), ['고마워요! 수고했어요!', 'gomawoyo! sugohaesseoyo!', t('quest.thanks')]);
    shop.toast(t('quest.done', { coins: coins + crowd, left: quests.left }) + (crowd ? ' ' + t('quest.crowd', { n: crowd }) : ''));
    missionEvent('square');
  } else if (q) {
    say(npc, $('labels'), ['부탁해요!', 'butakhaeyo!', questText(q)]);
    shop.toast(questText(q));
    // On the first path, say the tip again too (it is easy to miss the first time).
    const tip = q.starter != null && STARTER_TEXT[ROUTE_TIP[q.route] || STARTER[q.starter]?.tip]?.tip;
    if (tip) setTimeout(() => { if (visible()) showBubble(npc, $('labels'), '💡 ' + L(tip), 9000, 'chat npc-say'); }, 3000);
    if (q.starter != null && STARTER[q.starter]?.tip === 'trip') offerTrip(npc);
  } else if (quests.left) {
    const d = !atSquare && here?.store ? districtOfStore(here.store) : npc === welcomeNpc ? firstStop.district : null;
    const a = quests.start({
      route: npc === welcomeNpc ? firstStop.trip : null, // the first trip, from the welcome guide: one that fits where they started
      stores: storefronts.items.filter((i) => !i.alt && i.store.category !== 'home' && !placeClosed(i.store) && (!d || (i.store.category !== 'info' && districtOfStore(i.store) === d))).map((i) => i.store.id),
      has: (kind) => (kind !== 'pet' || Object.keys(ITEMS).some((id) => ITEMS[id].pet && inventory.has(id))) // only if you have a pet
        && (atSquare || (kind !== 'dance' && kind !== 'coffee')), // (those two point back to Seongsu)
    });
    say(npc, $('labels'), ['부탁 하나 들어줄래요?', 'butak hana deureojullaeyo?', questText(a)]);
    shop.toast(t('quest.new', { coins: a.starter != null ? STARTER_REWARD : QUEST_REWARD }));
    // On the first path the guide also gives a tip for this errand.
    const tip = a.starter != null && STARTER_TEXT[ROUTE_TIP[a.route] || STARTER[a.starter].tip]?.tip;
    if (tip) setTimeout(() => { if (visible()) showBubble(npc, $('labels'), '💡 ' + L(tip), 9000, 'chat npc-say'); }, 5200);
    if (a.starter != null && STARTER[a.starter].tip === 'trip') setTimeout(() => offerTrip(npc), 600);
  } else {
    say(npc, $('labels'), ['오늘은 끝! 내일 또 와요!', 'oneureun kkeut! naeil tto wayo!', t('quest.tomorrow')]);
  }
  refreshQuestChip();
}
$('quest-go').onclick = () => {
  const q = quests.active;
  const place = q && questPlace(q, quests.ready(questCtx()));
  if (!place) return;
  if (interior) leaveStore();
  setGuide(place);
};
$('quest-chip').onclick = () => {
  questFolded = !questFolded;
  try { localStorage.setItem(QUEST_FOLD_KEY, questFolded ? '1' : '0'); } catch { /* storage blocked */ }
  refreshQuestChip();
};
questChipReady = true;
refreshQuestChip();
createMissionSpot(); // (the mission bar sits under the pinned notices)

// On the square: near the guide, or in front of the big screen (the mission
// says "in front of the billboard", and the screen stands ~25 m from the guide
// at the square's west end, so its front is outside the guide's 14 m).
const onSquare = () => mode === 'street' && [[squareNpc?.ch.root, 14], [billboard?.root, 12]]
  .some(([o, r]) => o && Math.hypot(me.root.position.x - o.position.x, me.root.position.z - o.position.z) < r);

// Cooking with another player close by (core/together.js): a little extra
// once a day for each person, up to 5 people, and a seasoning for the day's
// first dish together. ok: a class ended with a medal (the ramen has none).
// (kind: 'cook', the only one for now)
const cookPairs = new CookPairs();
function togetherBonus(kind, ok = true) {
  if (!ok) return;
  const p = me.root.position;
  const friend = others.nearestFree(p.x, p.z, TOGETHER_RADIUS);
  if (!friend) return;
  const { coins, first, day } = cookPairs.cooked(friend.name);
  if (first) dishUpgrade.together();
  if (!coins) return;
  wallet.add(coins, { k: 'ledger.together' }, { r: 'cook', once: 'cook:' + day + ':' + friend.name });
  shop.toast(t('together.bonus', { name: friend.name, coins }));
}

// High five (core/together.js): both press 🙌 next to each other.
const hi5 = new HighFives();
function pressHi5(o) {
  net.sendEmote(hi5Msg(o.id));
  me.play('wave');
  showBubble(myLabel, $('labels'), '🙌');
  const r = hi5.press(o.id, o.name);
  if (r) hi5Done(o.id, r);
  else shop.toast(t('hi5.sent', { name: o.name }));
}
function onHi5(id) {
  const name = others.nameOf(id);
  const r = hi5.heard(id, name);
  if (r) hi5Done(id, r);
  else { shop.toast(t('hi5.asked', { name })); action = null; } // refresh the button
}
function hi5Done(id, { coins, who, day, full }) {
  me.play('cheer');
  others.emote(id, 'cheer', '🙌');
  showBubble(myLabel, $('labels'), '🙌');
  sfx.pop?.();
  if (coins) wallet.add(coins, { k: 'ledger.together' }, { r: 'together', once: 'hi5:' + day + ':' + who });
  shop.toast(t(coins ? 'hi5.doneCoins' : full ? 'hi5.doneFull' : 'hi5.done', { name: others.nameOf(id), coins, n: HI5_PAID_PER_DAY }));
  missionEvent('highfive');
}

const isNightNow = () => cycleMs(Date.now()) >= NIGHT_FROM; // (the game's night: core/show-clock.js)
function missionEvent(type, target, info = null) {
  if (quests.event(type, target)) {
    refreshQuestChip();
    if (quests.active?.kind === 'trip') onTripStep();
    if (quests.ready(questCtx())) shop.toast(t('quest.goBack'));
  }
  daily?.record(type, target); // (counted quietly: core/daily.js)
  // The day's missions are today's five people: the event may be a favour one asked for.
  if (todayPeople?.record(type, target, info)) renderDaily();
}
// Today's people (game/today-people.js), downloaded once the game is up:
// the people to find each Korean day, in place of the old five daily missions.
let todayPeople = null;
onDid((e, target, info) => missionEvent(e, target, info)); // (rooms and panels that load later: core/did.js)
// My traveller level, for Seoul Outing's "from Lv N" people: the server's
// my_level() ({ lv, … }). null until the server has levels (then nobody is
// held back and people come in order); asked again at most once a minute.
let storyLevel = null, storyLevelAt = 0, storyLevelOff = false;
function askStoryLevel() {
  if (storyLevelOff || !cloud.client || performance.now() - storyLevelAt < 60e3) return;
  storyLevelAt = performance.now();
  Promise.resolve(cloud.client.rpc('my_level')).then(({ data, error }) => {
    if (error) { storyLevelOff = true; return; } // (no such function yet)
    const lv = Number(data?.lv);
    if (Number.isFinite(lv) && lv !== storyLevel) { storyLevel = lv; todayPeople?.quest.sync(); renderDaily(); } // (someone may be back with one more ask)
  }, () => { storyLevelOff = true; });
}
import('./game/today-people.js').then(({ createTodayPeople }) => createTodayPeople({
  problem: createErrorSender((m) => cloud.reportError(m), 4), // (a person who can't be finished: the operator's error list)
  landmark: (type) => (mode === 'store' && interior?.forest?.items.find((l) => (l.mark || l.type) === type)) || map.landmarks.find((l) => l.inside?.includes(type)) || map.landmarks.find((l) => l.type === type), roomHas: (l) => !!interior?.forest?.items.includes(l), roomStamp: (id) => (interior?.forest?.stamp.id === id ? interior.forest.stamp : null), placeData: (id) => map.quarterPlaces?.find((p) => p.id === id)?.data, groundY: (x, z) => streetY(x, z), night: () => isNightNow(), riding: () => riding, wet: () => WET.has(weather.kind), stampName: (id) => L(tourStamps.find((s) => s.id === id)?.name || {}), checkedIn: () => daily.checkedInToday(), level: () => storyLevel,
  scene, renderer, labels: $('labels'), panelHost: $('daily-panel').parentElement, zones, storefronts, stations: () => subwayStations, guideSpot: () => squareNpc?.ch.root.position, wallet, randomLook, findFreeSpot,
  // (on an open park's lawn, or within m of it: walking there takes you into the park)
  inPark: (x, z, m = 0) => openParks.some((o) => [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].some(([dx, dz]) => { const [lx, lz] = parkLocal(o, x + dx, z + dz); return o.lawn ? pointInPoly(lx, lz, o.lawn) : Math.abs(lx) < PARK_IN.x && lz > PARK_IN.z0 && lz < PARK_IN.z1; })),
  toast: (m) => shop.toast(m), setGuide, leaveStore,
  blocked: (x, z, r = PLAYER_R) => collision.blocked(x, z, r), roads: map.roads, // (a person's spot must be ground you can walk to from a street)
  // (a person's or a favour's place on the map: its gu, how far, and walk / taxi / subway)
  showOnMap: (g, icon) => { const pos = myPlace(); mapView.show(pos.x, pos.z); mapView.peekAt(g, icon); },
  guAt: (x, z) => { const d = seoulGu?.find((k) => inPoly(x, z, k.p)); return d ? localName(d.name, getLanguage()) : ''; },
  closePanel: () => { $('daily-panel').hidden = true; },
  held: () => held, takeHeld: () => setHeld(null), bagCount: (g) => bag.countGifts(g), bagTake: (g, n) => bag.takeGifts(g, n), today: () => kstDay(), mode: () => mode, storeId: () => interior?.store.id || null, roomScene: () => interior?.scene || null, roomFloor: (x, z) => interior?.floorAt?.(x, z) || 0, seats: () => interior?.seats || null,
  me: () => me.root.position, wave: () => me.play?.('cheer'),
  refresh: () => { renderDaily(); action = STALE; },
  onDone: () => { renderDaily(); action = STALE; dishUpgrade.mission(); storyLevelAt = 0; askStoryLevel(); }, // 🧂 1 seasoning for each person finished, 3 a day (the server counts, 140_mission_seasoning_each.sql)
})).then((tp) => { todayPeople = tp; dailyGame.people = tp; npcs.hint = (o) => tp.streetClue(o); tp.quest.onChange(renderDaily); renderDaily(); }, (e) => console.warn('today-people', e));
import('./game/shop-ads.js').then((m) => m.shopAds(wallScreens, { base: import.meta.env.BASE_URL || '/', lang: getLanguage, shops: storeData })).catch(() => {}); // what the shops sell, on the big screens
if (Date.now() < Date.UTC(2026, 11, 31, 15)) import('./game/arctic-ads.js').then((m) => m.finlandAds(wallScreens.filter((w) => w.ad === 'finland'), billboard, { base: import.meta.env.BASE_URL || '/', lang: getLanguage })).catch(() => {}); // Fly to Finland, until the village closes
// Find Santa (game/santa-hunt.js), Christmas 2026 until 27 December KST: downloaded only then.
let santaHunt = null;
if (Date.now() < Date.UTC(2026, 11, 27, 15) || /[?&]santa=1\b/.test(location.search)) import('./game/santa-hunt.js').then(({ createSantaHunt }) => { santaHunt = createSantaHunt({
  scene, labels: $('labels'), makeNpc: (name, look) => makeNpc($('labels'), name, look), randomLook, placeLabels, groundY: (x, z) => streetY(x, z), roads: map.roads, fronts: () => storefronts.items,
  wallet, inventory, timedWear, bag, setPet, titleFresh: () => weeklyTitles.fresh(), sfx, toast: (m) => shop.toast(m, 6000),
  rpc: (fn) => (cloud.client ? cloud.client.rpc(fn) : Promise.resolve({ error: { message: 'offline' } })),
  panel: $('daily-panel'), // (no 🧭 to Santa: finding him is the game)
  refresh: () => { refreshWallet(); refreshItems(); action = STALE; },
}); }, (e) => console.warn('santa', e));
// The New Year's countdown at Modu Tower, midnight 1 January 2027 KST (game/newyear-tower.js): the night till the first sunrise, downloaded only then.
let newYear = null;
{ const test = +new URLSearchParams(location.search).get('newyear') || 0, from = Date.UTC(2026, 11, 31, 14, 36), until = Date.UTC(2026, 11, 31, 23, 4);
  const tryLoad = () => { const n = Date.now(); if (n > until && !test) return clearInterval(iv); if (newYear || (!test && n < from)) return; clearInterval(iv);
    import('./game/newyear-tower.js').then((m) => { newYear = m.createNewYearTower({ scene, camera, tower: () => landmarks.getObjectByName('another-tower'), bell: bosingakAt, bellHouse: () => landmarks.children.find((g) => g.userData.landmark === 'bosingak'), peak: { at: bukhan.summit, y: bukhan.y }, hold: holdHour, sunset: weather.sunset, sfx: () => sfx, toast: (m2, ms) => shop.toast(m2, ms), L, makeNpc: (name, look) => makeNpc($('labels'), name, look), randomLook, light: lowSpec, dark: darkness }, { test }); }, (e) => { console.warn('newyear-tower', e); }); };
  const iv = setInterval(tryLoad, 20e3); tryLoad(); }
daily.onChange(renderDaily);
onLanguageChange(renderDaily);
renderDaily();
$('daily-btn').onclick = () => { askStoryLevel(); renderDaily(); $('daily-panel').hidden = false; };
$('daily-close').onclick = () => { $('daily-panel').hidden = true; };
// Once a day, open the check-in card shortly after arriving.
// (after asking the server what it already paid today: this device's copy
// may be behind another device's, 쀼쀼 2026-12-14)
const dailySynced = walletReady.then(() => syncDaily()).catch(() => false);
walletReady.then(askStoryLevel, () => {});
if (daily.hasNews() && onboard >= 2) setTimeout(async () => { await dailySynced; if (daily.hasNews()) { renderDaily(); $('daily-panel').hidden = false; } }, 1200); // not in a new player's first minute
// Already checked in today (before the check-in gave seasoning, or on another device): today's 🧂 5 too.
// (twice: the cloud sign-in may still be on its way the first time; the server gives it once a day)
if (daily.checkedInToday()) for (const ms of [8000, 30000]) setTimeout(() => dishUpgrade.daily(), ms);
$('checkin-btn').onclick = async () => {
  const btn = $('checkin-btn');
  if (btn.disabled) return;
  btn.disabled = true; // (renderDaily sets it again)
  // Paid already today on the server (another device): show it as done.
  if (!(await syncDaily())) await dailySynced;
  renderDaily();
  if (daily.checkedInToday()) return;
  const n = daily.checkIn();
  if (n) shop.toast(t('daily.checked', { n }));
  if (n) missionEvent('checkin');
  if (n) dishUpgrade.daily(); // 🧂 5 seasoning with the check-in
};

// Hat workshop: shape, colour and patch. (game/hat-workshop.js)
const hatWorkshop = createHatWorkshop({
  get myLook() { return myLook; }, set myLook(v) { myLook = v; }, get me() { return me; }, $, cam, setLook,
  shop,
});
const { closeHatWorkshop, openHatWorkshop } = hatWorkshop;
// Modu Ballpark's big-screen moments: the wave, Dance Cam, Kiss Cam
// (game/ballpark-cams.js, downloaded with the stadium).
const ballparkCams = lazyPanel(() => import('./game/ballpark-cams.js').then(({ createBallparkCams }) => createBallparkCams({
  get interior() { return interior; }, get seated() { return seated; }, get me() { return me; }, get others() { return others; },
  get myId() { return myId; }, get sfx() { return sfx; }, renderer, myName: () => nickname,
  send: (m) => net.sendEmote(m), toast: (m) => shop.toast(m), blocked: (id) => safety.isBlocked(id, others.nameOf(id)),
  bubble: (text) => showBubble(myLabel, $('labels'), text), npcBubble: (o, text) => showBubble(o, $('labels'), text),
  clearAction: () => { action = STALE; },
})), { tick: () => {}, action: () => null, standingAction: () => null, more: () => [], onMsg: () => {}, scoreAct: () => null, teamHit: () => {} });
// The concert in Gocheok Sky Dome (game/gocheok-concert.js, downloaded with the hall).
const gocheok = lazyPanel(() => import('./game/gocheok-concert.js').then(({ createGocheokConcert }) => createGocheokConcert({
  get interior() { return interior; }, get me() { return me; }, get others() { return others; }, get myId() { return myId; }, get sfx() { return sfx; }, music, applyMusicBtn, renderer, cam, hud: $('hud'), button: $('action-btn'), onButton: () => !!action?.key?.startsWith?.('gc-'),
  send: (m) => net.sendEmote(m), toast: (m, ms) => shop.toast(m, ms), blocked: (id) => safety.isBlocked(id, others.nameOf(id)), myName: () => nickname, moveTo: (...a) => moveMeTo(...a), holdOwn: () => me.setHeld(heldKind()), bubble: (text) => showBubble(myLabel, $('labels'), text), clearAction: () => { action = STALE; },
})), { tick: () => {}, action: () => null, busy: () => false, onMsg: () => {}, leave: () => {}, here: () => false });
roomSounds.push({ here: () => gocheok.here(), on: () => gocheok.soundOn(), set: (on) => gocheok.setSound(on) });
// Café seats. Sitting snaps you onto the chair facing the table; moving or
// tapping Stand puts you back beside it. Others see it through the "sit" flag.
let seated = null;
function nearestSeat(p) {
  let best = null, bd = 1.3;
  for (const list of mode === 'street' ? [streetSeats, hanParks.seats] : [interior?.seats || []]) for (const s of list) { // (a Han River park on the street: its own too)
    const d = Math.hypot(p.x - s.x, p.z - s.z);
    const dd = d - (s.reach || 0); // (stands: sit from the deck in front of them)
    if (dd < bd && !others.seatTaken?.(...peerSpot(s.x, s.z))) { bd = dd; best = s; }
  }
  return best;
}
function sitDown(seat) {
  seated = seat;
  const fit = globalThis.__noSeatFit ? null : seatFit(activeScene, seat, [me.root, ...[...others.players.values()].map((q) => q.ch.root)], personK(me.root)); // on the seat's real top (game/seat-fit.js; __noSeatFit: the old fixed height, for comparing)
  me.root.position.set(fit?.x ?? seat.x, fit?.y ?? (seat.y || 0), fit?.z ?? seat.z); // (y: low on the edge of a stream)
  me.root.rotation.y = seat.ry;
  if (seat.bumper != null) cam.yaw = seat.ry + Math.PI; // a bumper car (a park ride): behind the wheel
  sendTimer = 0; // tell others right away
  missionEvent('sit');
  if (seat.grill) grillTable.ready().catch(() => {}); // a grill table: the 🥓 button
  if (seat.academy) academyUi.show();
  if (seat.sky) { cam.yaw = seat.sky.yaw; cam.pitch = seat.sky.pitch; } // (Rovaniemi's campfire: look up at the aurora, core/arctic-site.js)
  if (seat.sunset) { cam.yaw = seat.ry + Math.PI; cam.pitch = 0.2; shop.toast(sunsetNote(t)); } // Mangwon's sunset steps: face the sunset (game/sunset-spot.js)
  if (seat.sauna) saunaUi.show(seat.sauna); // the kiln or ice room bench
  else if (held?.kind === 'book' && !seat.academy && !seat.lie) shop.toast(L(BOOK_SIT_TEXT)); // a book in hand reads on any seat
  if (seat.rock) rocking.ready().catch(() => {}); // a rocking chair: the Rock button
  if (seat.roll) chairRoll.ready().then(() => { if (seated === seat && chairRoll.can()) shop.toast(t('roll.hint', { stand: t('shop.stand') })); }, () => {}); // a chair on wheels: the stick rolls it (at home)
  if (seat.derm) derm.ready().catch(() => {}); // a skin clinic bed: the 물광 button
}
function standUp() {
  if (!seated) return;
  finishHaircut(); // walking off mid-cut: the new style is already paid for
  const room = interior?.room, ex = interior?.exit; // (never up inside something: core/free-spot.js standClear, Yozi 2026-12-06 stuck in the board game café's shelf)
  const [sx, sz] = standClear(activeCollision, seated.stand, PLAYER_R + 0.05, room ? { room, door: ex ? [ex.x, ex.z - 1.4] : [0, room.d / 2 - 1] } : {});
  me.root.position.set(sx, seated.standY || 0, sz);
  if (seated.sauna && saunaUi.open) saunaUi.close();
  if (seated.beauty && beautyUi.open) beautyUi.close();
  if (seated.duck != null) duckBoats.onStandUp();
  if (seated.tarot && tarot.tarotUi.open) tarot.tarotUi.close(); // (a friend reading with us is told)
  if (seated.bumper != null) bumper.onStandUp();
  if (seated.rock) rocking.stop();
  if (seated.roll) chairRoll.stop(); // (the chair stays where it was rolled)
  if (seated.derm) derm.stop(); // (got up mid-care: it's paid for)
  seated = null;
  decorGame.unstick(true); // (a home: never up into a gap between other pieces, game/decor.js)
  sendTimer = 0;
}

const nearReader = (p) => [clerk, ...(interior?.readerNpcs || [])].find((r) => r && Math.hypot(p.x - r.ch.root.position.x, p.z - r.ch.root.position.z) < 1.9);
const nearStation = (p, kind, r = 1.8) => interior?.stations?.[kind]?.some((st) => Math.hypot(p.x - st.x, p.z - st.z) < r);
const hi5Target = (p) => !riding && !seated && others.nearestFree(p.x, p.z, 2);
function hi5Action(o) {
  const asked = hi5.waiting(o.id);
  return { key: 'hi5:' + o.id + asked, label: '🙌 ' + t(asked ? 'hi5.accept' : 'hi5.ask', { name: o.name }), run: () => pressHi5(o) };
}
// Street actions that can be next to each other (a shop door with people at
// it, the guide among a crowd): built in one place so the chooser can list
// them all, not only the one the button shows first.
const storeAct = (it) => (warmInterior(), roomTips.warm(it.store), storeDescs.load(), { key: 'enter:' + it.store.id, label: '🚪 ' + t('shop.enter', { name: localName(it.store.name, getLanguage()) }), run: () => roomTips.enter(it) });
const visitAct = (it) => ({ key: 'visit:' + it.store.id, label: '🏘️ ' + t('home.goVisit'), run: () => homeVisits().then((hv) => hv.openList(it), () => {}) });
const boardAt = (p) => { let best = null, d = 1.8; for (const q of noticeBoards) { const e = Math.hypot(p.x - q.x, p.z - q.z); if (e < d) { d = e; best = q; } } return best; }; // (the nearest: they stand close together)
const boardAct = (b) => (b.board === 'news'
  ? { key: 'board:news', label: '📢 ' + t('news.title'), run: () => openNews() }
  : b.board === 'rank' ? { key: 'board:rank', label: '🏆 ' + t('rank.board'), run: () => weeklyTitles.openBoard() }
  : { key: 'board:' + b.board, label: (b.board === 'ask' ? '📮 ' : '📋 ') + L(BOARD_TEXT[b.board]), run: () => boardUi.show(b.board) });
const stampAct = (it) => (stampBook.has(it.stamp.id)
  ? { key: 'stamp-note:' + it.stamp.id, label: '🔖 ' + L(STAMP_TEXT.open), run: () => pressStamp(it) }
  : { key: 'stamp:' + it.stamp.id, label: '🔖 ' + L(STAMP_TEXT.stamp) + ' · ' + L(it.stamp.name), run: () => pressStamp(it) });
const npcAct = (n, p) => n.act?.(p) || ({ key: 'npc:' + n.name, label: '👋 ' + t('npc.hi', { name: n.name }), run: () => { (n.owner || npcs).greet(n, p.x, p.z); missionEvent('talk', n.name); } });
// Yozi's ice cream sculptures in Seoul Forest (core/park-art.js).
const sculptureAct = (l) => ({ key: 'icecream:' + l.x + ',' + l.z, label: '🍦 ' + L(ICECREAM_TEXT.look), run: () => { me.play?.('wave'); shop.toast(fmt(L(ICECREAM_TEXT.about), { name: L(ICECREAM[l.model]) })); } });
// An Information Center's game guide hands out and takes errands too, so
// missions aren't only on Seongsu's square.
function infoMissionAct(p) {
  if (mode !== 'store' || interior?.store?.workshop !== 'info' || !clerk || onboard < 2) return null;
  if (Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) >= 2.8) return null;
  const q = quests.active;
  if (!q && !quests.left) return null;
  const label = q ? (quests.ready(questCtx()) ? '🎁 ' + t('quest.report') : '📜 ' + t('quest.check')) : '❗ ' + t('quest.take');
  return { key: 'info-quest:' + (q?.kind || '') + quests.left + (q && quests.ready(questCtx())), label, run: () => talkToGuide(clerk) };
}
// The square guide: the first high five, today's errand, or a chat.
function guideAct(p) {
  // The nearer of the square guide and the welcome guide in Bukchon.
  const dist = (n) => (n ? Math.hypot(p.x - n.ch.root.position.x, p.z - n.ch.root.position.z) : Infinity);
  const npc = dist(welcomeNpc) < dist(squareNpc) ? welcomeNpc : squareNpc;
  if (!npc) return null;
  const d = dist(npc);
  if (onboard === 0 && d < 3.2) return { key: 'onboard-hi5', label: '🙌 ' + L(ONBOARD_TEXT.button), run: () => onboardHi5(npc) };
  if (d >= 2.6) return null;
  const q = quests.active;
  if (q?.kind === 'highfive' && !quests.ready(questCtx())) { // a high-five errand saved before they stopped
    return { key: 'quest-hi5', label: '🙌 ' + L(ONBOARD_TEXT.button), run: () => {
      me.play('wave'); npc.ch.wave(); showBubble(myLabel, $('labels'), '🙌'); sfx.pop?.();
      missionEvent('highfive');
      setTimeout(() => talkToGuide(npc), 700); // report straight away
    } };
  }
  const pay = npc === squareNpc && todayPeople?.dueLabel(); // today's people left their pay here
  if (pay) return { key: 'people-pay:' + pay, label: pay, run: () => talkToGuide(npc) };
  const label = q ? (quests.ready(questCtx()) ? '🎁 ' + t('quest.report') : '📜 ' + t('quest.check')) : quests.left ? '❗ ' + t('quest.take') : '👋 ' + t('npc.hi', { name: t('quest.guide') });
  return { key: 'quest:' + (q?.kind || '') + quests.left + (q && quests.ready(questCtx())), label, run: () => talkToGuide(npc) };
}
const MAX_CHOICES = 6;
// Everything else close enough to do right now, besides what the button shows
// first: every player for a high five, the shop door, the guide, products on
// the shelf, a pet, a seat. Left out while riding, sitting or busy.
function moreActions(p, door) {
  const out = [];
  const hi5s = () => { for (const o of others.nearbyFree(p.x, p.z, 2)) out.push(hi5Action(o)); };
  if (mode === 'street') {
    if (riding || busking.performing || seoulDal.busy || namsanCable.busy || boatTaxi.busy) return out;
    if (door) out.push(storeAct(door));
    if (door?.store.category === 'home' && !door.store.movedTo) out.push(visitAct(door)); // (someone else's home: game/home-visits.js)
    hi5s();
    const g = guideAct(p); if (g) out.push(g);
    const b = boardAt(p); if (b) out.push(boardAct(b));
    const st = stampStands.nearest(p.x, p.z); if (st) out.push(stampAct(st));
    const bkc = bukchonAct(p); if (bkc) out.push(bkc);
    const jmc = jongmyoAct(p); if (jmc) out.push(jmc);
    const fy = !seated && folkYard.act(p); if (fy) out.push(fy);
    const ptm = !seated && potatoMarket.act(p); if (ptm) out.push(ptm);
    const cwl = !seated && climbWall.act(p); if (cwl) out.push(cwl);
    const arc = !seated && !riding && archery.act(p); if (arc) out.push(arc);
    const rcv = !seated && !riding && recurve.act(p); if (rcv) out.push(rcv);
    const frm = !seated && !riding && (farm.act(p) || seedShop.act(p)); if (frm) out.push(frm);
    const bsg = bosingakAct(p); if (bsg) out.push(bsg, bosingakAboutAct());
    if (namsanWalk.nearHeart(p)) out.push(...loveLockActs());
    if (!seated) out.push(...bukhan.acts(p)); // Baegundae's top: the painted view
    out.push(...templeLanterns.acts(p));
    if (!seated) out.push(...hanParks.actions(p)); // a Han River park's kiosk, fishing spots, boats and stalls
    if (!seated) out.push(...fishContest.acts(p)); // a fishing contest with a friend in the park
    if (!seated) out.push(...nightCarts.actions(p)); // a night food cart's counter
    if (!seated) out.push(...bungeoTruck.actions(p)); // the bungeoppang truck's
    const dgc = !seated && !riding && dalgonaCart.act(p); if (dgc) out.push(dgc); // the dalgona cart
    if (!seated && santaHunt?.act(p)) out.push(santaHunt.act(p)); // Santa, at Christmas
    if (!seated && escapeRoom.loaded && escapeRoom.streetAction(p)) out.push(escapeRoom.streetAction(p)); // an escape game out on the street (the Moon of Seoul's van)
    if (!seated) out.push(...xmasMarket.actions(p)); // a Christmas market booth
    if (!seated) out.push(...(squareTree?.acts(p) || [])); // the square's tree everyone decorates
    const bs = !seated && nearestSeat(p); if (bs) out.push(sitAct(bs));
    if (bs?.mat && !bs.cushion) out.push(matSitAct(bs));
    const pm = !seated && picnic.action(p); if (pm) out.push(pm);
    out.push(...picnic.foodActions(p)); // food on a picnic mat
    const fb = frisbee.action(p); if (fb) out.push(fb);
    if (!seated) out.push(...snowman.more(p)); // put a snowball on a bigger one: a snowman
    const ic = sculptureNear(map.landmarks, p.x, p.z); if (ic) out.push(sculptureAct(ic));
    if (muralSpot(p)) out.push(muralAct());
    if (wishSpot(p)) out.push(wishAct());
    const bk = busking.nearBusker(p.x, p.z); if (bk) out.push(buskerAct(bk));
    const n = todayPeople?.nearest(p.x, p.z) || npcs.nearest(p.x, p.z) || hanbokNpcs?.nearest(p.x, p.z) || gyeongnidan.nearest(p.x, p.z) || naksan.nearest(p.x, p.z) || neonAlley.nearest(p.x, p.z) || cityHall.nearest(p.x, p.z); if (n) out.push(npcAct(n, p));
    return out;
  }
  if (gocheok.busy()) return out; // (the light stick is tapped on the beat: nothing beside it)
  if (seated?.dome) return ballparkCams.more(); // ("no thanks" next to the Kiss Cam's kiss, 📊 Scoreboard)
  if (!interior || seated || beauty.surgery || ride || decorGame.decor?.editing || decorGame.decor?.carry) return out;
  if (interior.pool) { out.push(...poolGame.poolMore(p)); if (poolGame.pool.mode) return out; } // (racing or diving: only the pool's buttons)
  hi5s();
  if (interior.dome) { const sb = ballparkCams.scoreAct(); if (sb) out.push(sb); } // Modu Ballpark: 📊 Scoreboard up close
  const im = infoMissionAct(p); if (im) out.push(im);
  for (const pet of (interior.pets?.list || []).filter((q) => Math.hypot(p.x - q.root.position.x, p.z - q.root.position.z) < 1.6 + interior.pets.radius)) { if (myPetHere(pet)) petBond().catch(() => {}); out.push(petEntry(pet, p)); if (pet.adopt && !inventory.has(pet.adopt)) out.push(adoptAct(pet)); }
  if (!seated && santaHunt?.act(p)) out.push(santaHunt.act(p)); // Santa, popped into this shop
  if (!seated && (interior.arctic || interior.airDesk || interior.villageRoom)) out.push(...arctic.acts(p)); // (the North Pole's other buttons)
  if (interior.store?.adopt) out.push(...counterAdopts(p).filter((a) => !out.some((o) => o.key === a.key)));
  const seat = nearestSeat(p);
  if (seat) out.push(sitAct(seat));
  if (seat?.also && !others.seatTaken?.(...peerSpot(seat.also.x, seat.also.z))) out.push(sitAct(seat.also)); // (a loft bed: up on it, too)
  if (seat?.mat && !seat.cushion) out.push(matSitAct(seat));
  const tb = decorGame.tableAct(p); if (tb) out.push(tb); // a table at home: set food out, or eat at a friend's
  out.push(...carolMusic.acts(p)); // a record player at home: put on a carol record (game/carol-music.js)
  const pm = picnic.action(p); if (pm) out.push(pm);
  out.push(...picnic.foodActions(p)); // food on a picnic mat
  const fb = frisbee.action(p); if (fb) out.push(fb);
  if (interior.themepark) out.push(...balloonClown.actions(p), ...parkTickets.actions(p));
  if (interior.zooPark) out.push(...zooVisit.more(p));
  if (interior.hanRiver) out.push(...fishContest.acts(p)); // a fishing contest with a friend in the park
  const near = (interior.products || []).map((pr) => ({ pr, d: Math.hypot(p.x - pr.pos.x, p.z - pr.pos.z) })).filter((o) => o.d < 1.9).sort((a, b) => a.d - b.d);
  for (const { pr } of near.slice(0, 3)) out.push(lookAct(pr));
  { const bg = boardGames.homeAct(p); if (bg) out.push(bg); } // a board game set at home: also when a visitor stands nearer (game/board-games.js)
  out.push(...decorGame.pieceActs(p)); // my home: carry or put away the piece in front (game/decor.js)
  return out;
}
// Animal cafés: puppies and kittens waiting for a family roam with the
// café's own animals (not on display tables), and you can adopt them.
// store.adopt: [{ pet: item id, desc }]; pets you already have are not there.
function adoptables(store) {
  return (store.adopt || []).filter((a) => ITEMS[a.pet]?.pet && !inventory.has(a.pet))
    .map((a) => ({ ...ITEMS[a.pet].pet, adopt: a.pet, desc: a.desc }));
}
// At the counter every animal still waiting for a family can be met, wherever it has wandered off to.
const counterAdopts = (p) => (clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.4 ? (interior.pets?.list || []).filter((q) => q.adopt && !inventory.has(q.adopt)).map(adoptAct) : []);
const adoptAct = (pet) => ({ key: 'adopt:' + pet.adopt, label: '🏡 ' + fmt(L(ADOPT_TEXT.meet), { name: Pets.label(pet) }), run: () => {
  const it = ITEMS[pet.adopt];
  shop.openProduct({ id: 'adopt-' + pet.adopt, model: 'pet:' + pet.kind, color: pet.color, adopt: pet.adopt, price: 0, name: it.name,
    desc: { en: fmt(ADOPT_TEXT.desc.en, { desc: pet.desc?.en || '' }), ko: fmt(ADOPT_TEXT.desc.ko, { desc: pet.desc?.ko || pet.desc?.en || '' }), ja: fmt(ADOPT_TEXT.desc.ja, { desc: pet.desc?.en || '' }), zh: fmt(ADOPT_TEXT.desc.zh, { desc: pet.desc?.en || '' }) } });
} });
const petAct = (pet, p) => ({ key: 'pet:' + pet.name + (myPetHere(pet) ? ':' + (petBondLoaded?.label(pet.mine) || '') : ''), label: '🐾 ' + t('pet.pat', { name: Pets.label(pet) }) + (myPetHere(pet) && petBondLoaded ? ' · ' + petBondLoaded.label(pet.mine) : ''), // (my own pet at home: how close we are, game/pet-bond.js)
  run: () => { interior.pets.pet(pet, p.x, p.z); showBubble(myLabel, $('labels'), '😻'); missionEvent('pet'); if (myPetHere(pet)) petBond().then((b) => b.add(pet.mine, 'pat'), () => {}); } });
// My own pet at home that knows tricks: one button with its own list (pat + tricks, game/pet-bond.js homeMenu).
const petEntry = (pet, p) => (myPetHere(pet) && petBondLoaded?.homeMenu(pet, petAct(pet, p), Pets.label(pet))) || petAct(pet, p);
const myPetHere = (pet) => !!pet.mine && !!decorGame.decor && !decorGame.decor.guest;
const sitAct = (seat) => (seat.cushion // a dharma hall's cushion: sit on the floor facing the Buddhas (core/dharma-hall.js)
  ? { key: 'sit', label: '🪷 ' + t('shop.sit'), run: () => sitDown({ ...seat, lie: false }) }
  : seat.bed // a bed at home (core/furniture.js furnitureSeats)
  ? { key: 'lie-bed', label: '🛏️ ' + t('home.lie'), run: () => sitDown(seat) }
  : seat.mat
  ? { key: 'lie-mat', label: '🧺 ' + L(MAT_TEXT.lie), run: () => sitDown(seat) }
  : { key: `sit:${seat.x},${seat.z}`, label: (seat.edge ? '🌊 ' : '🪑 ') + t('shop.sit'), run: () => sitDown(seat) }); // 🌊 the edge of a stream (the key names the seat: along a row of seats the button must move on to the next one)
// On a picnic mat you can also sit up, facing the foot of the mat.
const matSitAct = (seat) => ({ key: 'sit-mat', label: seat.bed ? '🪑 ' + t('shop.sit') : '🧺 ' + L(MAT_TEXT.sit), run: () => sitDown({ ...seat, lie: false }) });
const lookAct = (pr) => ({ key: 'look:' + pr.product.id, label: '👀 ' + t('shop.look', { name: localName(pr.product.name, getLanguage()) }), run: () => shop.openProduct(pr.product) });
function updateAction(p, tSec) {
  let next = null, door = null;
  if (!$('route-panel').hidden && !(mode !== 'street' && nearRouteMap(p))) $('route-panel').hidden = true; // walked away
  if (mode === 'street') {
    let it = door = storefronts.nearby(p.x, p.z, tSec);
    if (it?.store.workshop === 'cablecar') it = door = null; // (the cable car's lower station: you get in at its door, game/namsan-cable.js)
    updateFarTextures(scene, p.x, p.z); // far boards and posters let go of their canvases (core/far-textures.js)
    const poop = !riding && nearestPoop(p);
    const sb = !riding && !seated ? snowman.action(p) : null; // a snowball to work on, or to start (src/game/snowman.js)
    if (basketball.basketShot) next = null; // mid-shot
    else if (seoulDal.busy || seoulDal.act(p)) next = seoulDal.act(p); // aboard Seoul Dal, or at its gate
    else if (!riding && namsanCable.act(p)) next = namsanCable.act(p); // in the Namsan cable car, or at a station's door
    else if (boatTaxi.busy || (!riding && boatTaxi.act(p))) next = boatTaxi.act(p); // on a Han River Boat Taxi, or on its pier
    else if (poop) next = { key: 'poop:' + poop.id, label: '🧻 ' + t('pet.clean'), run: () => cleanPoop(poop) };
    else if (seated?.duck != null) next = duckBoats.seatedAction(); // in a duck boat (a Han River park on the street)
    else if (it) next = storeAct(it);
    else if ((riding === 2 || isCar(riding) || riding === 5) && freeSeat() >= 0 && others.nearestFree(p.x, p.z, isCar(riding) ? 4.5 : 3)) {
      const o = others.nearestFree(p.x, p.z, isCar(riding) ? 4.5 : 3);
      const seat = freeSeat();
      next = { key: 'tandem-invite:' + o.id, label: (isCar(riding) ? '🚗 ' : riding === 5 ? '🏍️ ' : '🚲 ') + t('tandem.invite', { name: o.name }), run: () => { net.sendEmote(tandemMsg('invite', o.id, seat)); shop.toast(t('tandem.sent', { name: o.name })); } };
    } else if (riding === 1 && inSkate) next = { key: 'trick', label: '🤸 ' + L(SKATE_TEXT.trick), run: () => skater.tap() }; // (the bike button gets off)
    else if (riding) next = { key: 'bike-off', label: isCar(riding) ? '🚗 ' + t('car.off') : riding === 5 ? '🏍️ ' + t('bike.offShort') : '🚲 ' + t('bike.off'), run: () => setRiding(false) };
    else if (tandemInvite && performance.now() < tandemInvite.until && others.rootOf(tandemInvite.from) && others.rootOf(tandemInvite.from).position.distanceTo(p) < 6) {
      const inv = tandemInvite;
      next = { key: 'tandem-hop:' + inv.from, label: (isCar(others.kindOf(inv.from)) ? '🚗 ' : '🚲 ') + t('tandem.hopOn', { name: inv.name }), run: () => hopOn(inv) };
    }
    else if (sb && sb.key !== 'sb-make') next = sb; // working on a snowball
    else if (!riding && !seated && fishContest.act(p)) next = fishContest.act(p); // a friend asked me to a fishing contest (before the high five)
    else if (hi5Target(p)) next = hi5Action(hi5Target(p));
    else if (!riding && boardAt(p)) next = boardAct(boardAt(p));
    else if (!riding && !seated && prayer.act(p)) next = prayer.act(p); // in front of a temple's Buddha (game/prayer.js)
    else if (!riding && stampStands.nearest(p.x, p.z)) next = stampAct(stampStands.nearest(p.x, p.z));
    else if (!riding && bukchonAct(p)) next = bukchonAct(p);
    else if (!riding && jongmyoAct(p)) next = jongmyoAct(p);
    else if (!riding && bosingakAct(p)) next = bosingakAct(p);
    else if (!riding && palaceAct(p)) next = palaceAct(p);
    else if (!riding && namsanWalk.nearHeart(p)) next = loveLockActs()[0]; // the Namsan summit's love locks
    else if (!riding && !seated && bukhan.acts(p).length) next = bukhan.acts(p)[0]; // Baegundae's top: the painted view
    else if (!riding && templeLanterns.acts(p).length) next = templeLanterns.acts(p)[0]; // my lantern on Jogyesa's canopy
    else if (!riding && !seated && hanParks.actions(p).length) next = hanParks.actions(p)[0]; // a Han River park: the kiosk, fishing, the boats
    else if (!riding && !seated && nightCarts.actions(p).length) next = nightCarts.actions(p)[0]; // a night food cart
    else if (!riding && !seated && escapeRoom.loaded && escapeRoom.streetAction(p)) next = escapeRoom.streetAction(p); // an escape game out on the street
    else if (!riding && !seated && santaHunt?.act(p)) next = santaHunt.act(p); // Santa walking by (game/santa-hunt.js)
    else if (!riding && !seated && bungeoTruck.actions(p).length) next = bungeoTruck.actions(p)[0]; // the bungeoppang truck
    else if (!riding && !seated && dalgonaCart.act(p)) next = dalgonaCart.act(p); // the dalgona cart
    else if (!riding && !seated && xmasMarket.actions(p).length) next = xmasMarket.actions(p)[0]; // a Christmas market booth
    else if (!riding && !seated && squareTree?.acts(p).length) next = squareTree.acts(p)[0]; // the square's tree: hang an ornament
    else if (seated?.street) next = { key: 'stand', label: '🧍 ' + t('shop.stand'), run: () => standUp() }; // a park bench
    else if (!riding && nearestSeat(p)) next = sitAct(nearestSeat(p));
    else if (!riding && picnic.action(p)) next = picnic.action(p); // a picnic mat on the park lawn
    else if (!riding && frisbee.action(p)) next = frisbee.action(p); // fetch with your pet on the lawn
    else if (!riding && !seated && ginkgo.act(p)) next = ginkgo.act(p); // shake a ginkgo (game/ginkgo.js)
    else if (!riding && sculptureNear(map.landmarks, p.x, p.z)) next = sculptureAct(sculptureNear(map.landmarks, p.x, p.z));
    else if (!riding && muralSpot(p)) next = muralAct();
    else if (!riding && wishSpot(p)) next = wishAct();
    else if (!riding && !seated && nearCourt(p) && !basketUi.open) next = { key: 'basket', label: '🏀 ' + L(BASKET_OPEN), run: () => basketUi.show() };
    else if (!riding && !seated && folkYard.act(p)) next = folkYard.act(p); // Namsangol's folk games
    else if (!riding && !seated && potatoMarket.act(p)) next = potatoMarket.act(p); // Potato Market's mats
    else if (!riding && !seated && climbWall.act(p)) next = climbWall.act(p); // Ttukseom's climbing wall (not open yet)
    else if (!riding && !seated && archery.act(p)) next = archery.act(p); // Modu Archery Range: a round of 국궁
    else if (!riding && !seated && recurve.act(p)) next = recurve.act(p); // Modu Archery Field: Olympic-style archery
    else if (!riding && !seated && farm.act(p)) next = farm.act(p); // the weekend farm's beds and stall
    else if (!riding && !seated && seedShop.act(p)) next = seedShop.act(p); // the seed shop by Heunginjimun
    else if (guideAct(p)) next = guideAct(p);
    else if (sb) next = sb; // start a snowball
    else if (!riding && inSkate && !seated) next = { key: 'skate-ride', label: `${VEHICLE_ICON[garage.current.type]} ${L(SKATE_TEXT.ride)}`, run: () => setRiding(1) };
    else if (buskPlay.buskAction(p, riding)) next = buskPlay.buskAction(p, riding); // the busking stage, the buskers
    else if (palaceShow?.nearGuard(p.x, p.z)) {    } else if (palaceShow?.nearGuard(p.x, p.z)) {
      const g = palaceShow.nearGuard(p.x, p.z);
      next = { key: 'guard:' + g.home.x, label: '👋 ' + t('npc.hi', { name: '수문장' }), run: () => palaceShow.greet(g, p.x, p.z) };
    } else {
      const n = todayPeople?.nearest(p.x, p.z) || npcs.nearest(p.x, p.z) || hanbokNpcs?.nearest(p.x, p.z) || gyeongnidan.nearest(p.x, p.z) || naksan.nearest(p.x, p.z) || neonAlley.nearest(p.x, p.z) || cityHall.nearest(p.x, p.z);
      if (n) next = npcAct(n, p);
    }
  } else {
    const ex = interior.exit;
    const seat = !seated && nearestSeat(p);
    const tarotNext = interior.store?.workshop === 'tarot' && !seated?.tarot ? tarot.tarotAction(p, seat) : null;
    // (someone of Seoul Outing who stands in this shop, by its door: talk to them, unless the way out is nearer)
    const pn = !seated && todayPeople?.nearest(p.x, p.z), exD = ex && !interior.noExit ? Math.hypot(p.x - ex.x, p.z - ex.z) : 9;
    const inPerson = pn?.home && (exD >= 1.6 || Math.hypot(p.x - pn.ch.root.position.x, p.z - pn.ch.root.position.z) < exD) ? pn : null;
    if (beauty.surgery) {
      next = null;
    } else if (inPerson) {
      next = npcAct(inPerson, p);
    } else if (!seated && santaHunt?.act(p)) {
      next = santaHunt.act(p); // Santa, popped into this shop
    } else if (interior.train && subway.villainAction(p)) {
      next = subway.villainAction(p); // 🤫 ask the noisy passenger to keep it down
    } else if (interior.subway && !seated && p.x > GATE_X + 0.5 && Math.abs(p.z) > DOOR_Z - 2.6 && interior.subway.doorsOpen(p.z >= 0 ? 0 : 1) && stationStores.length > 1) {
      const t = p.z >= 0 ? 0 : 1, to = stationStores[stationIndex()].towards?.[t === 0 ? 'up' : 'down'];
      next = { key: 'metro-board:' + t, label: `🚇 ${L(METRO_TEXT.board)} · ${L(t === 0 ? METRO_TEXT.up : METRO_TEXT.down)} → ${to ? localName(to, getLanguage()) : ''}`, run: () => boardTrain(t, interior.subway.doorsOpen(t) || 0.5) };
    } else if (interior.subway && !seated && nearRouteMap(p)) {
      next = { key: 'route-map', label: '🗺️ ' + L(ROUTE_MAP_TEXT.view), run: openRouteMap };
    } else if (interior.subway && !seated && interior.subway.vending?.some((v) => Math.hypot(p.x - v.x, p.z - v.z) < 1.3)) {
      next = { key: 'vending', label: '🥤 ' + L(VENDING_TEXT.open), run: openVending };
    } else if (interior.subway && !seated && gateAt(p.x, p.z)) {
      const g = gateAt(p.x, p.z);
      next = g.inside
        ? { key: 'gate-out', label: '🚪 ' + L(GATE_TEXT.out), run: () => passGate(g, false) }
        : gateFree() // out by mistake: back in free for 5 min (the key ticks so the time does)
          ? { key: 'gate-in-free:' + gateFree(), label: '🎫 ' + t('gate.freeAgain', { t: `${Math.floor(gateFree() / 60)}:${String(gateFree() % 60).padStart(2, '0')}` }), run: () => passGate(g, true) }
          : { key: 'gate-in', label: `🎫 ${L(GATE_TEXT.in)} · 🪙 ${FARE}`, run: () => passGate(g, true) };
    } else if (!seated && (interior.arctic || interior.airDesk || interior.villageRoom) && arctic.action(p)) {
      next = arctic.action(p); // the North Pole special: the ticket, the gate, a fishing hole, the stall, the café, the way home (game/arctic.js)
    } else if (!seated && interior.openSky && botanic.action(p)) {
      next = botanic.action(p); // Seoul Botanic Park: a gate of the garden, the greenhouse's door
    } else if (!interior.noExit && interior.front?.parkFront && Math.hypot(p.x - ex.x, p.z - ex.z) < 1.6) {
      next = { key: 'haunt-out', label: '🚪 ' + L(interior.store.back || (interior.store.workshop === 'runway' ? roomKit().RUNWAY_TEXT.toHall : interior.confession ? roomKit().CONFESSION_TEXT.back : HAUNT_TEXT.back)), run: () => backToPark() };
    } else if (!interior.noExit && !interior.store.open && Math.hypot(p.x - ex.x, p.z - ex.z) < 1.6) { // (an open park: walk off the lawn)
      next = { key: 'exit', label: '🚪 ' + t('shop.leave'), run: walkOutOf };
    } else if (interior.iceRink && iceRink.action()) {
      next = iceRink.action(); // on the ice: jump, and call the landing
    } else if (!seated && nearPeerMeal(p)) {
      const pm = nearPeerMeal(p);
      next = { key: 'bite:' + pm.owner, label: '😋 ' + fmt(L(DINE_TEXT.share), { name: others.nameOf(pm.owner) || '?' }), run: () => stealBite(pm) };
    } else if (decorGame.decor?.editing || decorGame.decor?.carry) {
      // decorate mode: walk up to a piece to rotate, move or remove it
      // (or carrying one picked up straight from the room: put it down)
      const it = nearestPiece(p);
      if (decorGame.decor.carry) next = { key: 'put-down', label: '📍 ' + t('home.putDown'), run: () => { if (putDown()) closePiece(); } };
      else if (it) next = { key: 'piece:' + decorGame.decor.items.indexOf(it), label: '✋ ' + localName(furnitureById(it.id).name, getLanguage()), run: () => openPiece(it) };
      else if (!decorGame.decor.picked) closePiece();
    } else if (!seated && prayer.act(p)) { // at the cathedral's altar rail (game/prayer.js)
      next = prayer.act(p);
    } else if (!seated && holyWater.act(p)) { // by its holy water fonts (game/holy-water.js)
      next = holyWater.act(p);
    } else if (!seated && stampStands.nearest(p.x, p.z, interior.store.id)) {
      next = stampAct(stampStands.nearest(p.x, p.z, interior.store.id));
    } else if (ride?.kind === 'coaster') { // no getting off mid-air: the button switches the view
      const first = ride.view === 'first';
      next = { key: 'coaster-view:' + ride.view, label: (first ? '🎥 ' : '👀 ') + L(first ? COASTER_TEXT.third : COASTER_TEXT.first), run: () => { ride.view = first ? 'third' : 'first'; ride.cam = null; action = STALE; } };
    } else if (ride && ride.kind !== 'coaster' && rideLocked(ride.kind, ride.seat, rideClock())) { // the bar is down: the button switches the view
      // (the Ferris wheel adds a scenic view from outside the gondola: third → scenic → seat)
      const to = ride.view === 'first' ? 'third' : ride.kind === 'wheel' && ride.view === 'third' ? 'scenic' : 'first';
      next = { key: 'ride-view:' + ride.view, label: to === 'scenic' ? '🏞️ ' + t('ride.scenic') : (to === 'third' ? '🎥 ' : '👀 ') + L(to === 'third' ? COASTER_TEXT.third : COASTER_TEXT.first), run: () => { ride.view = to; rideCam.reset(); action = STALE; } };
    } else if (ride) {
      next = { key: 'ride-off', label: '🚪 ' + t('ride.off'), run: () => endRide() };
    } else if (rideRoom() && (riding === CART || riding === 2) && freeSeat() >= 0 && others.nearestFree(p.x, p.z, 4.5)) { // the zoo's cart: offer a friend a seat
      const o = others.nearestFree(p.x, p.z, 4.5), seat = freeSeat();
      next = { key: 'tandem-invite:' + o.id, label: (riding === 2 ? '🚲 ' : '🛺 ') + t('tandem.invite', { name: o.name }), run: () => { net.sendEmote(tandemMsg('invite', o.id, seat)); shop.toast(t('tandem.sent', { name: o.name })); } };
    } else if (rideRoom() && (riding === 3 || riding === 2)) {
      next = { key: 'bike-off', label: (interior.tandem ? '🚲 ' + t('bike.offShort') : '🛺 ' + t('car.off')), run: () => setRiding(false) };
    } else if (rideRoom() && !riding && tandemInvite && performance.now() < tandemInvite.until && others.rootOf(tandemInvite.from)?.position.distanceTo(p) < 6) {
      const inv = tandemInvite;
      next = { key: 'tandem-hop:' + inv.from, label: (interior.tandem ? '🚲 ' : '🛺 ') + t('tandem.hopOn', { name: inv.name }), run: () => hopOn(inv) };
    } else if (interior.zooPark && zooVisit.action(p)) {
      next = zooVisit.action(p); // the zoo: carts, feeding, the keeper, the hippo's watermelon, the Sea Animals hall
    } else if (interior.themepark && coasterAction(p)) {
      next = coasterAction(p);
    } else if (interior.themepark && parkTickets.actions(p).length) {
      next = parkTickets.actions(p)[0]; // the ticket guide (the island) or the booth (below): what's what, then each ticket in the more list
    } else if (interior.themepark && balloonClown.actions(p).length) {
      next = balloonClown.actions(p)[0]; // (the other balloons are in the more list)
    } else if (interior.bumper && bumper.action(p)) {
      next = bumper.action(p);
    } else if (!seated && nearStation(p, 'confessional', 1.3)) {
      next = { key: 'confess-in', label: '🕯️ ' + L(roomKit().CONFESSION_TEXT.enter), run: () => enterConfession() };
    } else if (nearStation(p, 'runwayDoor', 1.8)) {
      next = { key: 'runway-in', label: '👠 ' + L(roomKit().RUNWAY_TEXT.enter), run: () => enterRunwayRoom() };
    } else if (interior.themepark && nearStation(p, 'hauntedHouse', 1.8)) {
      next = { key: 'haunt-in', label: '👻 ' + L(HAUNT_TEXT.enter), run: () => enterHaunted() };
    } else if ((interior.island && nearStation(p, 'underground', 1.8)) || nearStation(p, 'liftUp', 1.6)) { // Modu Land's island: the stairs down to the rest of the park; the 63 tower's lobby: the lift up to its deck
      const under = storefronts.items.find((i) => i.store.below === interior.store.id), up = !interior.island;
      if (under) next = { key: 'underground', label: (up ? '🛗 ' : '⬇️ ') + t('shop.enter', { name: localName(under.store.name, getLanguage()) }), run: () => roomTips.enter(under) };
    } else if (interior.rides?.find((st) => Math.hypot(p.x - st.x, p.z - st.z) < 2.2)) {
      const st = interior.rides.find((q) => Math.hypot(p.x - q.x, p.z - q.z) < 2.2);
      next = parkRideAction(st);
    } else if (seated?.surgery) {
      next = null; // lie still: the team is at work
    } else if (seated?.own) { next = null; // (driving huskies, in the ice hole: they have their own buttons)
    } else if (seated?.derm) { // a skin clinic bed (game/derm.js)
      next = derm.loaded ? derm.action() : null;
    } else if (seated?.beauty) {
      const kind = seated.beauty;
      next = { key: 'beauty:' + kind, label: BEAUTY_ICON[kind] + ' ' + t(kind + '.open'), run: () => openBeauty(kind) };
    } else if (seated?.sauna) {
      next = { key: 'sauna:' + seated.sauna, label: (seated.sauna === 'hot' ? '🔥 ' : '🧊 ') + t(seated.sauna === 'hot' ? 'sauna.hot' : 'sauna.ice'), run: () => saunaUi.show(seated.sauna) };
    } else if (seated?.grill && dining.meal?.seat !== seated) { // a Dwaejimaru table: grill at it (game/grill-table.js; a dish ordered here: eat it first)
      next = grillTable.loaded ? grillTable.action() : null;
    } else if (seated && isDining(interior.store)) {
      next = dineAction();
    } else if (seated?.duck != null) { // in a duck boat (game/duck-boats.js)
      next = duckBoats.seatedAction();
    } else if (seated?.pc) { // a free PC in the PC방
      next = arcadeGame.camOn() ? null : { key: 'aim', label: '🎮 ' + L(arcadeGame.ARCADE_OPEN.aim), run: () => openArcade('strike') }; // the team shooter (game/strike.js), aim practice in its menu
    } else if (seated?.fortune) { // before the fortune master, or on the star sofa
      next = fortune.action(p, seated);
    } else if (seated?.tarot) {
      next = { key: 'tarot', label: '🔮 ' + L(tarot.TAROT_TEXT.open), run: () => { tarot.tarotReader()?.ch.wave(); tarot.tarotUi.show(); } };
    } else if (tarotNext) {
      next = tarotNext;
    } else if (interior.pool && !seated && poolGame.poolAction(p)) {
      next = poolGame.poolAction(p);
    } else if (gocheok.busy()) { // Gocheok Sky Dome: the light stick, the encore, up on stage
      next = gocheok.action();
    } else if (seated?.dome && ballparkCams.action()) { // Modu Ballpark: kiss, dance, the wave
      next = ballparkCams.action();
    } else if (interior.dome && !seated && ballparkCams.standingAction()) { // a foul ball coming down by you
      next = ballparkCams.standingAction();
    } else if (seated?.rock && rocking.loaded) { // a rocking chair: Rock / Stop rocking (moving gets up)
      next = rocking.action();
    } else if (seated) {
      next = { key: 'stand', label: '🧍 ' + t('shop.stand'), run: () => standUp() };
    } else if (nearStation(p, 'runway', 1.6) && !runwayUi.open) {
      next = { key: 'runway', label: '👠 ' + L(roomKit().RUNWAY_TEXT.open), run: () => runwayUi.show() };
    } else if (liveStage.action(p)) {
      next = liveStage.action(p);
    } else if (nearStation(p, 'karaoke')) {
      const { booth } = interior.stations.karaoke.reduce((a, b) => (Math.hypot(p.x - b.x, p.z - b.z) < Math.hypot(p.x - a.x, p.z - a.z) ? b : a));
      next = booth == null ? { key: 'karaoke', label: '🎤 ' + t('game.karaoke'), run: () => karaokeUi.show() } : { key: 'noraebang', label: '🎤 ' + t('game.sing'), run: () => noraebang.show(booth) };
    } else if (nearStation(p, 'photo', 2.2)) {
      const kind = interior.store.workshop;
      next = { key: 'photo', label: '📸 ' + t(kind === 'photo1' ? 'game.photo1' : kind === 'photobw' ? 'game.photobw' : 'game.photo'), run: () => photoUi.show(kind) };
    } else if (nearStation(p, 'academy', 1.8)) {
      next = { key: 'academy', label: '🏫 ' + L(ACADEMY_OPEN), run: () => academyUi.show() };
    } else if (interior.stations?.lift && Math.hypot(p.x - interior.stations.lift.x, p.z - interior.stations.lift.z) < 1.6) {
      next = { key: 'lift', label: '🛗 ' + L(roomKit().MUSEUM_TEXT.lift), run: () => museumUi.showLift(roomKit().floorOf(interior.store), goMuseumFloor, interior.store.category === 'memorial' ? memorialFloors() : interior.store.workshop === 'photo-show' ? roomKit().photoFloors(getLanguage() === 'ko', interior.store) : undefined) };
    } else if (nearStation(p, 'flower', 1.3)) {
      next = { key: 'flower', label: '💐 ' + L(roomKit().MEMORIAL_TEXT.flower), run: () => layMemorialFlower() };
    } else if (roomKit().nearestPainting(interior.stations?.panels, p.x, p.z, 2)) {
      const pn = roomKit().nearestPainting(interior.stations.panels, p.x, p.z, 2).painting;
      next = { key: 'panel:' + pn.kind, label: `📖 ${L(roomKit().MEMORIAL_TEXT.read)} · ${localName(pn.title, getLanguage())}`, run: () => museumUi.showText(pn) };
    } else if (roomKit().nearestPainting(interior.stations?.paintings, p.x, p.z)) {
      const pt = roomKit().nearestPainting(interior.stations.paintings, p.x, p.z).painting;
      next = { key: 'painting:' + pt.id, label: `${pt.credit || pt.photo ? '📷' : '🖼️'} ${L(pt.credit || pt.photo ? roomKit().MEMORIAL_TEXT.look : roomKit().MUSEUM_TEXT.look)} · ${pt.credit || pt.photo ? localName(pt.title, getLanguage()) : getLanguage() === 'ko' ? pt.title.ko : pt.title.en}`, run: () => museumUi.show(pt) };
    } else if (nearStation(p, 'books', 1.5)) {
      const shelf = interior.stations.books.reduce((a, st) => (Math.hypot(p.x - st.x, p.z - st.z) < Math.hypot(p.x - a.x, p.z - a.z) ? st : a));
      next = { key: 'books:' + shelf.section, label: '📚 ' + t('book.pick'), run: () => bookUi.showShelf(shelf.section) };
    } else if (interior.stations?.gym?.find((st) => Math.hypot(p.x - st.x, p.z - st.z) < 1.4)) {
      const st = interior.stations.gym.find((q) => Math.hypot(p.x - q.x, p.z - q.z) < 1.4);
      next = { key: 'gym:' + st.kind, label: '💪 ' + t('gym.' + st.kind), run: () => {
        if (st.lie) { useGymSpot(st, st.kind); return; } // the bench: lie down on it
        if (st.bar) { me.root.position.set(st.x, 0, st.z); me.root.rotation.y = 0; } // hang under the bar
        gymUi.show(st.kind);
      } };
    } else if (!gymUi.open && studioSpot(p)) {
      const st = studioSpot(p);
      next = st.kind === 'yoga'
        ? { key: 'studio:yoga', label: '🧘 ' + L(STUDIO_ACT.yoga), run: () => useGymSpot(st, 'yoga') }
        : { key: 'studio:reformer', label: '🤸 ' + L(STUDIO_ACT.reformer), run: () => useGymSpot(st, 'reformer') };
    } else if (instructor && Math.hypot(p.x - instructor.ch.root.position.x, p.z - instructor.ch.root.position.z) < 2.2) {
      next = { key: 'instructor', label: '💬 ' + t('gym.talk', { name: L(INSTRUCTOR_NAME) }), run: () => talkToInstructor() };
    } else if (trainer && Math.hypot(p.x - trainer.ch.root.position.x, p.z - trainer.ch.root.position.z) < 2.4) {
      next = { key: 'trainer', label: '💬 ' + t('gym.talk', { name: L(TRAINER_NAME) }), run: () => talkToTrainer() };
    } else if (interior.stations?.sauna?.find((st) => Math.hypot(p.x - st.x, p.z - st.z) < 2)) {
      const st = interior.stations.sauna.find((q) => Math.hypot(p.x - q.x, p.z - q.z) < 2);
      next = { key: 'sauna:' + st.kind, label: (st.kind === 'hot' ? '🔥 ' : '🧊 ') + t(st.kind === 'hot' ? 'sauna.hot' : 'sauna.ice'), run: () => saunaUi.show(st.kind) };
    } else if (nearStation(p, 'fight', 1.5)) { // the fighting game cabinet (game/brawl.js)
      next = arcadeGame.camOn() ? null : { key: 'fight', label: '🥊 ' + L(arcadeGame.ARCADE_OPEN.fight), run: () => openArcade('fight') };
    } else if (nearStation(p, 'watch', 2.6)) {
      next = arcadeGame.camOn() ? null : { key: 'watch', label: '📺 ' + L(arcadeGame.ARCADE_OPEN.watch), run: () => openArcade('watch') };
    } else if (nearStation(p, 'claw')) {
      const { count } = interior.stations.claw.reduce((a, b) => (Math.hypot(p.x - b.x, p.z - b.z) < Math.hypot(p.x - a.x, p.z - a.z) ? b : a));
      next = { key: count ? 'claw10' : 'claw', label: count ? '⏱️ ' + t('game.claw10') : '🧸 ' + t('game.claw'), run: () => clawUi.show(count) };
    } else if (nearStation(p, 'batting', 1.8)) {
      next = { key: 'batting', label: '⚾ ' + L(arcadeGame.ARCADE_OPEN.batting), run: () => openArcade('batting') };
    } else if (nearStation(p, 'bowling', 1.4)) {
      next = arcadeGame.camOn() ? null : { key: 'bowling', label: '🎳 ' + L(arcadeGame.ARCADE_OPEN.bowling) + (arcadeGame.bowlInvite() ? ' ⚔️' : ''), run: () => openArcade('bowling') };
    } else if (nearStation(p, 'gallery', 2.2)) {
      next = { key: 'gallery', label: '🎯 ' + L(arcadeGame.ARCADE_OPEN.gallery), run: () => openArcade('gallery') };
    } else if (nearStation(p, 'hauntGallery', 2)) {
      next = { key: 'hauntGallery', label: '🏮 ' + L(arcadeGame.ARCADE_OPEN.hauntGallery), run: () => openArcade('hauntGallery') };
    } else if (nearStation(p, 'boardPass', 1.7)) {
      next = boardGames.passAct(); // (the café's three-hour pass, at its counter)
    } else if (nearStation(p, 'boardgames', 1.1)) {
      next = boardGames.panel.open ? null : { key: 'boardgames', label: '🎲 ' + L(BOARD_GAMES_OPEN), run: () => boardGames.open() };
    } else if (nearStation(p, 'darts', 1.6)) {
      next = arcadeGame.camOn() ? null : { key: 'darts', label: '🎯 ' + L(arcadeGame.ARCADE_OPEN.darts) + (freshInvite() ? ' ⚔️' : ''), run: () => openArcade('darts') };
    } else if (duckBoats.boardAction(p)) {
      next = duckBoats.boardAction(p);
    } else if (martCounter(p)) {
      // Han River park: DAILY MART's counter (ramyeon and eggs for the ramen machine).
      next = martAct();
    } else if (orderAtCounter(p)) {
      const who = orderAtCounter(p);
      next = { key: 'counter', label: '🧾 ' + L(COUNTER_ORDER), run: () => { who.ch.wave(); counterUi.show(interior.store); } };
    } else if (interior.store.workshop === 'pocha' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      next = { key: 'pocha', label: '🌶️ ' + t('game.pocha'), run: () => { clerk.ch.wave(); pochaUi.show(); } };
    } else if (interior.tv && Math.hypot(p.x - interior.tv.x, p.z - interior.tv.z) < 2.6) {
      next = interior.store.cinema
        ? { key: 'kpop', label: '🎬 ' + t('cinema.open'), run: () => kpop.open() }
        : { key: 'kpop', label: '📺 ' + t('kpop.open'), run: () => kpop.open() };
    } else if (nearFishing(p)) {
      next = { key: 'fish', label: '🎣 ' + t('fish.open'), run: () => openFishing() };
    } else if (nearStation(p, 'tastier', 1.9)) { // a cooking class's kitchen: make a dish tastier (any dish, at any class: game/dish-upgrade.js)
      next = dishUpgrade.action(clerk);
    } else if (nearStation(p, 'tteok', 1.3)) {
      next = { key: 'tteok', label: '🍡 ' + L(TTEOK_TEXT.open), run: () => { clerk?.ch.wave(); tteokUi.show(); } };
    } else if (nearStation(p, 'bibimbap', 1.3)) {
      next = { key: 'bibimbap', label: '🥗 ' + L(BIBIMBAP_TEXT.open), run: () => { clerk?.ch.wave(); bibimbapUi.show(); } };
    } else if (nearStation(p, 'kimbap', 1.3)) {
      next = { key: 'kimbap', label: '🍙 ' + L(KIMBAP_TEXT.open), run: () => { clerk?.ch.wave(); kimbapUi.show(); } };
    } else if (nearStation(p, 'japchae', 1.3)) {
      next = { key: 'japchae', label: '🍝 ' + L(JAPCHAE_TEXT.open), run: () => { clerk?.ch.wave(); japchaeUi.show(); } };
    } else if (['japchae', 'kimbap', 'tteok', 'bibimbap'].includes(interior.store.workshop) && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.4) {
      const hint = L({ kimbap: KIMBAP_TEXT, tteok: TTEOK_TEXT, bibimbap: BIBIMBAP_TEXT }[interior.store.workshop]?.hint || JAPCHAE_TEXT.hint);
      next = { key: 'japchae-hint', label: '💬 ' + hint, run: () => { clerk.ch.wave(); shop.toast(hint); } };
    } else if (nearStation(p, 'kimchi', 1.3)) {
      next = { key: 'kimchi', label: '🥬 ' + L(KIMCHI_TEXT.open), run: () => { clerk?.ch.wave(); kimchiUi.show(); } };
    } else if (CRAFT[interior.store.craft] && clerk && !seated && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      const kind = interior.store.craft;
      next = { key: 'craft:' + kind, label: `${CRAFT[kind].icon} ${L(BK_TEXT[kind])} · 🪙 ${CRAFT[kind].price}`, run: () => { clerk.ch.wave(); bukchonUi.craft(kind); } };
    } else if (interior.store.workshop === 'kimchi' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.4) {
      next = { key: 'kimchi-hint', label: '💬 ' + L(KIMCHI_TEXT.hint), run: () => { clerk.ch.wave(); shop.toast(L(KIMCHI_TEXT.hint)); } };
    } else if (nearSpot(hanPark()?.fishBuy, p, 1.6)) {
      next = { key: 'market', label: '🐟 ' + t('fish.sellOpen'), run: () => marketUi.show() }; // the park's fish buyer
    } else if (nearSpot(hanPark()?.ramen, p, 1.8)) {
      next = { key: 'ramen', label: '🍜 ' + t('ramen.open'), run: () => ramenUi.show() };
    } else if (BEAUTY_SHOPS.includes(interior.store.workshop) && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      const hint = t(isClinic(interior.store.workshop) ? 'beauty.lie' : 'beauty.sit');
      next = { key: 'beauty-hint', label: '💬 ' + hint, run: () => { clerk.ch.wave(); shop.toast(hint); } };
    } else if (interior.store.workshop === 'kimchi-buy' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      next = { key: 'kimchi-sell', label: '🧺 ' + MARKET_L('open'), run: () => { clerk.ch.wave(); say(clerk, $('labels'), BOSS_LINES.hello); kimchiSellUi.show(); } };
    } else if (interior.store.workshop === 'fishmarket' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      next = { key: 'market', label: '🐟 ' + t('fish.sellOpen'), run: () => openMarket() };
    } else if (interior.store.resale && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      next = { key: 'resale', label: '♻️ ' + L(roomKit().RESALE_TEXT.open), run: () => { clerk.ch.wave(); resaleUi.show(); } };
    } else if (interior.store.workshop === 'escape' && escapeRoom.action(p)) { // the escape room's desk, clues, locks and levers
      next = escapeRoom.action(p);
    } else if (interior.store.workshop === 'golf' && screenGolf.action(p)) { // screen golf: the desk and the free mats
      next = screenGolf.action(p);
    } else if (['tojeong', 'starmatch', 'saju'].includes(interior.store.workshop) && fortune.action(p)) {
      next = fortune.action(p);
    } else if (interior.store.workshop === 'dance' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 3) {
      next = { key: 'dance', label: '💃 ' + t('dance.open'), run: () => { clerk.ch.wave(); if (!danceAcademyOpen()) { shop.toast(t('dance.soon')); return; } danceAcademy.openDesk(); } };
    } else if (interior.store.usedFurniture && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      next = { key: 'usedf', label: '🪑 ' + t('usedf.open'), run: () => { clerk.ch.wave(); usedFurnUi.show(); } };
    } else if (clubs.clubState && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 4.5) {
      next = { key: 'club', label: '🎧 ' + L(CLUB_TEXT.open), run: () => openClubPanel() };
    } else if (clubs.clubState && !seated) { // anywhere on the club floor: dance to the beat
      next = { key: 'dance:' + dancing, label: (dancing ? '🛑 ' : '💃 ') + L(dancing ? DANCE_TEXT.stop : DANCE_TEXT.start), run: () => { dancing = !dancing; if (dancing) missionEvent('dance'); action = STALE; } };
    } else if (listenBar.listening) {
      next = { key: 'listen-off', label: '🎧 ' + L(roomKit().LISTEN_TEXT.off), run: () => listenBar.stop() };
    } else if (interior.stations?.listening && roomKit().nearestStation(interior.stations.listening, p.x, p.z)) {
      const st = roomKit().nearestStation(interior.stations.listening, p.x, p.z);
      next = { key: 'listen', label: '🎧 ' + L(roomKit().LISTEN_TEXT.open), run: () => listenBar.open(st) };
    } else if (interior.turntable && Math.hypot(p.x - interior.turntable.x, p.z - interior.turntable.z) < 2) {
      next = { key: 'lp', label: '💿 ' + t('lp.open'), run: () => openLpPanel() };
    } else if (interior.store.workshop === 'bike' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      next = { key: 'bikeshop', label: '🚲 ' + L(BIKE_TEXT.open), run: () => { clerk.ch.wave(); openBikeShop(interior.store); } };
    } else if (interior.store.workshop === 'grill' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      next = { key: 'grill', label: '🥓 ' + t('grill.open'), run: () => { clerk.ch.wave(); shop.toast(t('grill.sitHint')); } }; // (grilled at the tables now: game/grill-table.js)
    } else if (interior.store.workshop === 'order' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      next = { key: 'order', label: '🍢 ' + t('order.start'), run: () => openOrder() };
    } else if (interior.store.workshop === 'emblem' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      next = { key: 'emblem', label: '🏷️ ' + t('emblem.open'), run: () => { clerk.ch.wave(); emblemUi.show(); } };
    } else if (interior.store.workshop === 'info' && (clerk || areaGuide)) {
      // Two guides at the desk: whichever one you stand closer to.
      const dist = (o) => (o ? Math.hypot(p.x - o.ch.root.position.x, p.z - o.ch.root.position.z) : Infinity);
      const area = dist(areaGuide) < dist(clerk);
      const d = districtOfStore(interior.store);
      const name = L(AREA[d]?.name || { en: d });
      if (Math.min(dist(clerk), dist(areaGuide)) < 2.8) {
        next = area
          ? { key: 'info-area', label: '🗺️ ' + fmt(L(INFO_TEXT.askArea), { name }), run: () => { areaGuide.ch.wave(); infoUi.showArea(d); } }
          : quests.active && quests.ready(questCtx()) ? infoMissionAct(p) // a mission to report comes first
            : { key: 'info-game', label: '🎮 ' + L(INFO_TEXT.askGame), run: () => { clerk.ch.wave(); infoUi.showGame(); } };
      }
    } else if (interior.store.workshop === 'bank' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.8) {
      next = { key: 'bank', label: bankGame.actionLabel(), run: () => { clerk.ch.wave(); bankGame.openBank(); } };
    } else if (interior.store.workshop === 'invest' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.8) {
      next = { key: 'invest', label: invest.actionLabel(), run: () => { clerk.ch.wave(); invest.openDesk(); } };
    } else if (interior.store.workshop === 'tarot' && !seated && nearReader(p)) {
      const r = nearReader(p);
      next = { key: 'tarot-hint', label: '💬 ' + L(tarot.TAROT_TEXT.hint), run: () => { r.ch.wave(); say(r, $('labels'), tarot.TAROT_LINES[0]); shop.toast(L(tarot.TAROT_TEXT.hint)); } };
    } else if (interior.store.workshop === 'hat' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      next = { key: 'hat', label: '🧢 ' + t('hat.make'), run: () => { clerk.ch.wave(); openHatWorkshop(); } };
    } else if (jobOf(interior.store) && interior.store.workshop !== 'pocha' && clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.6) {
      const job = jobOf(interior.store);
      next = { key: 'job', label: '💼 ' + fmt(L(JOB_TEXT.work), { role: L(JOB_TEXT.role[job]) }), run: () => { clerk.ch.wave(); openJob(job); } };
    } else if (interior.store.adopt && counterAdopts(p).length) { // an animal café's counter: adopt there too (Yozi 2026-12-01)
      next = counterAdopts(p)[0];
    } else if (clerk && Math.hypot(p.x - clerk.ch.root.position.x, p.z - clerk.ch.root.position.z) < 2.2) {
      next = { key: 'clerk', label: '👋 ' + t('npc.hi', { name: clerk.name }), run: () => { clerk.ch.wave(); const lines = PHRASES[interior?.store.workshop === 'photo-show' ? 'photoshow' : ['library', 'school', 'museum', 'memorial', 'culture'].includes(interior?.store.category) ? interior.store.category : 'shop']; say(clerk, $('labels'), lines[Math.floor(Math.random() * lines.length)]); } };
    } else if (interior.pets?.nearest(p.x, p.z)) {
      next = petEntry(interior.pets.nearest(p.x, p.z), p);
    } else if (hi5Target(p)) {
      next = hi5Action(hi5Target(p));
    } else if (decorGame.plantAct(p)) { // a pot plant at home: water it (game/decor.js)
      next = decorGame.plantAct(p);
    } else if (decorGame.lampAct(p)) { // a lamp at home: switch it on or off (game/decor.js)
      next = decorGame.lampAct(p);
    } else if (decorGame.tankAct(p)) { // a fish tank at home: put fish in or take them out
      next = decorGame.tankAct(p);
    } else if (decorGame.applianceAct(p)) { // the fridge, washer or microwave at home
      next = decorGame.applianceAct(p);
    } else if (decorGame.pcAct(p)) { // a desk with a computer at home: the investing window (game/invest.js)
      next = decorGame.pcAct(p);
    } else if (decorGame.closetAct(p)) { // a wardrobe at home: 🪞 Style, you big in front of the camera
      next = decorGame.closetAct(p);
    } else if (!seat && decorGame.tableAct(p)) { // a table at home: set food out, or eat at a friend's (game/table-food.js)
      next = decorGame.tableAct(p);
    } else if (boardGames.homeAct(p)) { // a board game set at home: ask the visitors to a game (game/board-games.js)
      next = boardGames.homeAct(p);
    } else if (decorGame.plantAct(p, false)) { // (a plant that has had its water today)
      next = decorGame.plantAct(p, false);
    } else if (picnic.action(p)) {
      next = picnic.action(p);
    } else if (frisbee.action(p)) {
      next = frisbee.action(p);
    } else if (seat) {
      next = sitAct(seat);
    } else {
      let best = null, bestD = 1.9;
      for (const pr of interior.products) {
        const d = Math.hypot(p.x - pr.pos.x, p.z - pr.pos.z);
        if (d < bestD) { bestD = d; best = pr; }
      }
      if (best) next = lookAct(best);
      else shop.closeProduct();
    }
  }
  // More than one thing in reach (a crowd to high five, the clerk and a
  // product, a shop door with people at it): the button shows the first and
  // a "+N", and a tap opens a list to pick from.
  if (next || mode === 'street' || interior) {
    const seen = new Set(), opts = [];
    for (const o of [next, ...moreActions(p, door)]) if (o && !seen.has(o.key) && opts.length < MAX_CHOICES) { seen.add(o.key); opts.push(o); }
    if (next?.now) next = opts[0]; // (watering a plant: at once, no list to pick from. Yozi 2026-11-21)
    else if (opts.length === 1 && opts[0].sub) next = { key: 'pick:' + opts[0].key, label: opts[0].label.replace(/ ▸$/, ''), opts: opts[0].sub, run: () => toggleChooser() }; // (only my pet here: its own list straight away)
    else if (opts.length > 1) next = { key: 'pick:' + opts.map((o) => o.key).join('|'), label: opts[0].label, opts, run: () => toggleChooser() };
    else next = opts[0] || null;
  }
  if (next?.key !== action?.key) {
    action = next;
    $('action-btn').hidden = !action;
    if (action) setActionLabel(action.label, action.opts?.length);
    else shop.closeProduct();
    syncChooser();
  }
}
onLanguageChange(() => { action = STALE; });

function updateGuide(p, dt) {
  if (!guideHere()) return;
  if (routeLine.mesh.parent !== activeScene) activeScene.add(routeLine.mesh);
  // A person walks around: follow where they are now, and when we get
  // close they stop and wait for us.
  if (guide.kind === 'npc') {
    const o = npcs.list.find((n) => n.name === guide.id);
    if (o) {
      const moved = Math.hypot(o.ch.root.position.x - guide.x, o.ch.root.position.z - guide.z);
      guide.x = o.ch.root.position.x;
      guide.z = o.ch.root.position.z;
      if (moved > 3) { routePoly = null; routeTimer = 0; }
      if (Math.hypot(guide.x - p.x, guide.z - p.z) < 25) o.pause = Math.max(o.pause || 0, 1);
    }
  }
  const dx = guide.x - p.x, dz = guide.z - p.z;
  const dist = Math.hypot(dx, dz);
  // Plan a route once; then just trim the part already walked, and plan
  // again only when we wander off it.
  routeTimer -= dt;
  if (routeTimer <= 0) {
    routeTimer = 0.5;
    if (!routePoly || routePlanner.stale(p.x, p.z) || nearestOnPoly(routePoly, p.x, p.z).d > 6) routePoly = planRoute(p.x, p.z, guide.x, guide.z);
    else routePoly = trimPoly(routePoly, p.x, p.z);
    const poly = routePoly;
    routeLine.set(poly);
    routeLen = 0;
    for (let i = 1; i < poly.length; i++) routeLen += Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
  }
  // Arrived: close by, and not just on the other side of a wall.
  if (dist < (guide.kind === 'npc' ? 2.5 : guide.room ? 12 : 6) && routeLen < (guide.room ? 15 : 10)) { // (in the room: beside it, a pen or a pond can't be walked into)
    shop.toast(t('guide.arrived', { label: guide.label }));
    clearGuide();
    return;
  }
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
  const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  const ang = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz);
  $('guide-arrow').style.transform = `rotate(${ang}rad)`;
  $('guide-text').textContent = t('guide.to', { label: guide.label, m: Math.round(Math.max(dist, routeLen)) });
}

// ---------- Loop ----------
function resize() {
  if (viewResting) return; // (measured again when it is back)
  const w = innerWidth, h = innerHeight;
  gfx.fit();
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
// A room with its own picture over the whole screen: nothing of ours on the graphics card meanwhile (game/gpu-janitor.js freeAll).
let viewResting = false;
function restView(on) {
  if (on === viewResting) return;
  viewResting = on;
  canvas.style.visibility = on ? 'hidden' : '';
  if (on) { gpuJanitor.freeAll(); renderer.setSize(2, 2, false); } else resize();
}
resize();

const timer = new THREE.Timer();
let streetTimer = 0, speed01 = 0;
const tmp = new THREE.Vector3();

function guardPosition() {
  const r = me.root.position;
  const bad = ![r.x, r.y, r.z, cam.yaw, cam.pitch, cam.dist].every(Number.isFinite);
  if (!bad) { lastGood.x = r.x; lastGood.z = r.z; lastGood.yaw = cam.yaw; lastGood.ok = true; return; }
  reportProblem(`position reset (x=${r.x}, z=${r.z}, yaw=${cam.yaw}, mode=${mode}, riding=${riding}, wx=${weather.kind}, speed=${wxSpeed()}, gym=${gymLog.boost})`);
  r.set(lastGood.x, 0, lastGood.z);
  cam.yaw = lastGood.yaw;
  if (!Number.isFinite(cam.pitch)) cam.pitch = 0.42;
  if (!Number.isFinite(cam.dist)) cam.dist = zoomRange().base;
  if (!lastGood.ok && square) r.set(square.x, 0, square.z + 3);
}
// Snow settles on the street (core/snow-cover.js): everything built by now,
// so the shaders are ready before it first snows; while there's snow, parts
// of the city built later (first visits) are given it too.
// Big instanced meshes (trees, reeds, flowers…) cut into tiles so the ones
// out of view are skipped (core/split-instances.js). Same picture, far less work.
splitInstances(scene);
// The street trees' tiles (one per 80 m) past the fog too: three.js only
// skips the ones off screen, and ~50 tiles of trees behind the fog were
// still drawn every frame from most places (far-draw-audit, 2026-11-25).
for (const o of scene.getObjectByName('world')?.children || []) if (o.isInstancedMesh && o.material.fog !== false) farCull.add(o);
// The walls, roofs and roads too, with the size switch: real blocks are many (game/split-mesh.js).
if (QUARTER) import('./game/later-cells.js').then(({ createLaterCells, letGo }) => { laterHanok = createLaterCells(hanokLater, (o) => { enclosureSkip.add(o); farCull.add(o); }, undefined, undefined, (o) => { enclosureSkip.delete(o); farCull.remove(o); letGo(o); }); }).catch(() => {});
// Before the first frame: drawn whole once, it was sent to the graphics chip twice and cut up while you took your first steps.
splitter?.splitCity(scene.getObjectByName('world'), farCull, map.buildings);
const farPeople = new FarPeople();
coverScene(scene);
let snowCoverAt = 0;
// First-person view (game/first-person.js): V or Settings only.
const firstPerson = createFirstPerson({
  camera, canvas, cam, me, t, toast: (s) => shop.toast(s),
  canUse: () => !arcadeGame.camOn() && !archery.playing && !recurve.playing && !ride && !namsanCable.busy && !boatTaxi.busy && !sky.busy && !heli.busy && !beauty.beautyCam && !hatWorkshop.hatDraft && !fishCam && !runwayCam && !DEBUG_TOP,
});
// Phones: the stick turns the view as you walk (game/touch-steer.js).
const touchSteer = createTouchSteer({ input, cam, t, toast: (s) => shop.toast(s) });
// Settings › Game settings: hide the buttons, and where the joystick sits. (game/screen-layout.js)
import('./game/screen-layout.js').then(({ createScreenLayout }) => {
  createScreenLayout({ input, hud: $('hud'), t, toast: (s) => shop.toast(s), isTouch: input.isTouch, onMinimap: (on) => { minimapAlways = on; } });
}).catch(() => { /* the default layout */ });
// The 📷 under the eye: the game view only, to save or share. (game/screen-shot.js)
import('./game/screen-shot.js').then(({ createScreenShot }) => {
  createScreenShot({ hud: $('hud'), t, toast: (s) => shop.toast(s), isTouch: input.isTouch, grabFrame: (cb) => { frameReq = cb; } });
}).catch(() => { /* no button */ });
// The zoom bar on the left (game/zoom-bar.js), and how near and far the camera goes.
// (the zoo's Sea Animals hall is a room too: the camera stays under its ceiling)
const zoomRange = () => (mode === 'store' ? { near: ROOM_NEAR, far: interior?.zooHall ? 6.5 : ROOM_FAR, base: everydayDist() } : { near: STREET_NEAR, far: STREET_FAR, base: streetDist() });
let zoomBar = null, barZoomed = false; // (barZoomed: moved since the last frame)
import('./game/zoom-bar.js').then(({ createZoomBar }) => {
  zoomBar = createZoomBar({ hud: $('hud'), cam, t, range: zoomRange, onZoom: () => { barZoomed = true; } });
}).catch(() => { /* the wheel and the pinch still zoom */ });
// The camera eases round behind you as you walk (game/follow-cam.js).
const followCam = createFollowCam({ cam, me, t, toast: (s) => shop.toast(s) });
const turnBack = createTurnBack({ cam, moveRef }); // (running back, toward the camera: the view comes round)
const screenCovered = createScreenCovered();
let mapPause = 0; // (seconds since other players last moved while the map is open)
let streetStaff = []; // whose name tags the street shows now
// Shaders for everything on the map, built once now rather than the first
// time each kind comes into view while walking (a stall each time).
setTimeout(() => renderer.compileAsync(scene, camera).catch(() => {}), 1500);
renderer.setAnimationLoop((now) => {
  if (!gfx.frame(now) || taxi.skipFrame(now)) return; // (at most 60 frames a second; fewer behind the taxi scene: game/taxi.js)
  guardPosition();
  timer.update();
  const dt = Math.max(0, Math.min(timer.getDelta(), 0.05)); // (never back in time: a clock set back)
  input.update();

  const look = touchSteer.look(input.consumeLook()); // (phones, walking: drag tilts only)
  if (look.dx || look.dy || barZoomed) manualCamT = 2;
  manualCamT -= dt;
  if (!firstPerson.look(look)) {
    cam.yaw -= look.dx * 0.006;
    cam.pitch = THREE.MathUtils.clamp(cam.pitch + look.dy * 0.004, beauty.beautyCam ? 0.05 : (mode === 'street' && towerLook.min(me.root.position)) || (decorGame.decor ? HOME_ROOM_LOOK.minPitch : skyLook() ? -0.12 : 0.12), 1.25); // (at home: up to the ceiling)
    cam.dist = THREE.MathUtils.clamp(cam.dist + look.zoom, beauty.beautyCam ? 0.8 : zoomRange().near, sky.busy || heli.busy ? 90 : zoomRange().far);
  }
  const plainView = firstPerson.canHold() && !firstPerson.active() && !screenGolf.playing && !seoulDal.busy; // (the everyday view, behind you)
  camZoom.update({ onStreet: mode === 'street', plain: plainView, zoomed: !!look.zoom || barZoomed });
  barZoomed = false;
  zoomBar?.update(plainView);
  gearBtn.update(dt, me.root.position);

  // Movement relative to the camera. While the stick is held in one
  // direction we keep the camera angle from when it was pushed, so the
  // character walks in a straight line while the camera swings round behind
  // (instead of circling). A new direction uses the current camera angle.
  const { x: mx, y: my } = screenCovered.sheet || archery.playing || recurve.playing ? { x: 0, y: 0 } : input.move; // (the bag, 🪞 Style or MODUTALK open: stand still, game/screen-covered.js)
  const mag = Math.hypot(mx, my);
  if (mag > 0.05) {
    const sa = Math.atan2(mx, my);
    if (moveRef.stick === null || Math.abs(Math.atan2(Math.sin(sa - moveRef.stick), Math.cos(sa - moveRef.stick))) > 0.6) {
      moveRef.yaw = cam.yaw;
      moveRef.stick = sa;
    }
  } else moveRef.stick = null;
  if (manualCamT > 0) moveRef.yaw = cam.yaw; // the player is steering the view
  const canSteer = !seated && !screenGolf.playing && !archery.playing && !recurve.playing && !arcadeGame.camOn() && !ride && !namsanCable.busy && !boatTaxi.busy && !sky.busy && !heli.busy && riding !== 3 && !firstPerson.active() && !beauty.beautyCam && !hatWorkshop.hatDraft && !fishCam && !runwayCam && !(runwayUi.walking && mode === 'store');
  const stickTurning = touchSteer.turn(dt, mx, turnBack.state === 'behind' ? Math.abs(my) : my, canSteer);
  if (stickTurning && turnBack.state === 'idle') moveRef.yaw = cam.yaw; // (walk where the turning view faces)
  turnBack.update(dt, { mx, my, fast: !!riding || (input.run && !stamina.tired && !steadyWalk), can: canSteer && followCam.on && !seoulDal.busy && !iceRink.skating, dragged: !!(look.dx || look.dy) || manualCamT > 0, steers: touchSteer.on });
  firstPerson.steer(moveRef); // (first person: always where you look)
  const p = me.root.position;
  const px0 = p.x, pz0 = p.z; // to measure how far my bike went this frame
  if (riding === 3) {
    // On someone's back seat: ride along behind them, pedalling at their pace.
    const front = others.predicted(tandemDriver);
    if (!front) tandemGone(tandemDriver);
    else {
      const ox = p.x, oz = p.z;
      const [sx, sz] = seatPosition(front, others.kindOf(tandemDriver), mySeat);
      // Follow the driver's live (predicted) spot; light smoothing hides the
      // small corrections when a new update arrives.
      const k = 1 - Math.exp(-dt * 25);
      p.set(ox + (sx - ox) * k, 0, oz + (sz - oz) * k);
      me.root.rotation.y = front.rotation.y;
      speed01 = THREE.MathUtils.lerp(speed01, Math.min(1, Math.hypot(p.x - ox, p.z - oz) / dt / BIKE), Math.min(1, dt * 5));
    }
  }
  if (mode === 'store' && interior?.store.workshop === 'runway') runwayTick(dt); // (walking with friends: the line)
  if (mode === 'store') interior?.tick?.(dt, me.root.position); // amusement park rides, the haunted house
  if (mode === 'store') parkRiders.tick(interior?.riderNpcs, ride && ride.kind !== 'coaster' && ride.view === 'first' ? camera.position : null); // (guests on the carousel and the ship; from your seat, one whose head comes into the camera steps out of sight)
  else landmarks.userData.tick(performance.now() / 1000); // Modu Land's wheel, coaster and drop tower
  if (mode === 'street' && streams.length) { streamModels.userData.tick(performance.now() / 1000); updateWishes(); } // ripples, waterfall, lanterns
  updateDroneShow();
  updateFireworks();
  rainbowFountain.update();
  carolMusic.tick();
  updateRide(dt);
  const aboard = !!(ride || namsanCable.view);
  if (aboard !== document.body.classList.contains('on-ride')) { document.body.classList.toggle('on-ride', aboard); document.body.classList.toggle('cable-view', !!namsanCable.view); } // (no name tags or bubbles while you ride: just the ride)
  namsanCable.update(dt);
  if (seated?.street && (mode !== 'street' || Math.hypot(p.x - seated.x, p.z - seated.z) > 1)) seated = null; // moved off the bench (a warp, a shop)
  if (seated && !seated.surgery && seated.duck == null && seated.bumper == null && seated.camel == null && !seated.sleigh && !seated.own && !boardGames.seated && !(seated.roll && chairRoll.can()) && mag > 0.3) standUp(); // (get off a duck boat, a bumper car or a camel with its button; a chair on wheels at home rolls)
  updateDucks(dt);
  seoulDal.update(p, dt); // (carries me up and down in the gondola)
  boatTaxi.update(p, dt); // (carries me down the river on the boat)
  tandemRent.update(p, dt); // (the rented tandem's meter; given back on getting off)
  climbWall.update(p);
  archery.update(p, dt); // (the archery range: loads when near; a round in play)
  recurve.update(p, dt); // (the archery field in Ttukseom: the same)
  farm.update(p, dt); // (the weekend farm: loads when near, the crops grow)
  seedShop.update(p, dt);
  updateOpenParks(dt);
  if (mode === 'street') hanParks.update(dt, p); // Han River parks laid on the street
  if (mode === 'street') nightCarts.update(dt, p); // the night food carts (Myeongdong)
  if (mode === 'street') bungeoTruck.update(dt, p); // the bungeoppang truck, in the snow
  if (mode === 'street') dalgonaCart.update(dt, p);
  if (mode === 'street' && escapeRoom.loaded) escapeRoom.streetUpdate(dt, p); // an escape game out on the street
  if (mode === 'street') xmasMarket.update(dt, p); // the Christmas markets, in December
  if (mode === 'street') botanic.update(p); // Seoul Botanic Park: its glass and its lid
  if (mode === 'street') royalTombs.update(p, dt); // Seonjeongneung: its visitors
  if (!bumper.loaded && mode === 'store' && interior?.bumper) bumper.ready().catch(() => {});
  bumper.tick(dt);
  rocking.tick(dt); // (sat in a rocking chair)
  grillTable.tick(dt); // (grilling at a table, and others' meat on theirs)
  chairRoll.tick(dt, mx, my); // (rolling a gaming chair at home)
  derm.tick(dt); // (the skin clinic's care)
  if (!iceRink.loaded && mode === 'store' && interior?.iceRink) iceRink.ready().catch(() => {});
  if (!arctic.loaded && mode === 'store' && (interior?.airDesk || interior?.arctic)) arctic.ready().catch(() => {});
  iceRink.tick(dt, p, mx, my); // (on the ice it does the moving: no walking below)
  updateSurgery(dt);
  updateHaircut(dt);
  if (dancing && (mag > 0.3 || !clubs.clubState)) { dancing = false; action = STALE; }
  // Off the bench or reformer as soon as you move (or close the panel); off
  // a yoga mat once you walk away from it.
  if (gymSpot && (!gymUi.open || (gymSpot.back ? mag > 0.3 : Math.hypot(p.x - gymSpot.x, p.z - gymSpot.z) > 1.2))) { leaveGymSpot(); action = STALE; }
  if (mode === 'store') updateStudio();
  if (interior?.stations?.benchBar) { // the rack's bar is gone while someone lifts it
    const lifting = me.activityName === 'bench' || [...others.players.values()].some((q) => !q.hidden && q.target?.ac === 'bench');
    for (const m of interior.stations.benchBar) m.visible = !lifting;
  }
  prayer.tick(p, mag);
  holyWater.tick(p, mag);
  moktak.tick(p, dt, mode === 'street', inDharmaHall());
  if (busking.performing && (mag > 0.3 || mode !== 'street' || riding || !busking.stageAt(p.x, p.z))) stopBusking();
  me.activity(currentActivity());
  fishRig.update(dt, me);
  updatePeerRigs(dt);
  if (me.activityName === 'read' && !myLabel.bubble) showBubble(myLabel, $('labels'), t('book.reading'), 3000);
  if (autoWalk && mag > 0.05) setAutoWalk(false); // the player took over
  const steady = steadyWalk && !riding;
  // Walking only in the Quiet Zone (Bukchon) and in the cathedral.
  const inCathedral = mode === 'store' && !!(interior?.massNpcs || interior?.stageShow); // (and in the Opera Theater)
  if (interior?.stageShow && mode === 'store' && input.run && mag > 0.05 && interior.stageShow.shh()) { showBubble(myLabel, $('labels'), '🤫'); shop.toast(L(roomKit().STAGE_TEXT.shh)); }
  if (inCathedral && interior.massNpcs && input.run && mag > 0.05 && interior.massNpcs.shh()) { showBubble(myLabel, $('labels'), '🤫'); shop.toast(L(roomKit().CATHEDRAL_TEXT.shh)); }
  const quiet = updateQuiet(p, mag > 0.05 || !!autoWalk) || inCathedral;
  const running = updateStamina(dt, input.run && !riding && !steadyWalk && !quiet, mag > 0.05 && !seated);
  if (mode === 'street') bukhan.run(p, dt, running); // (running on Bukhansan's paths you may trip: game/bukhansan-walk.js)
  if (sky.busy) speed01 = sky.fly(dt, p, mx, my, moveRef.yaw, input.run); // flying (operators)
  else if (heli.busy) speed01 = heli.fly(dt, p, mx, my, moveRef.yaw, input.run); // in an operator's helicopter
  else if (tunnel.busy) speed01 = 0; // digging a tunnel (operators): game/tunnel.js moves us
  else if (mag > 0.05 && !seated && !ride && !namsanCable.busy && !seoulDal.busy && !boatTaxi.busy && riding !== 3 && !(runwayUi.walking && mode === 'store') && !iceRink.skating) {
    walkedFor += dt;
    if (walkedFor > 0.8) dismissHelp();
    const inStore = mode === 'store' && !interior.store.open; // (an open-air park is the street's: its pace too, or you'd lurch at its edge)
    const walkPace = steady ? (inStore ? STORE_STEADY : STEADY) : (inStore ? STORE_WALK : WALK);
    const speed = (riding ? rideSpeed() : (running ? (inStore ? STORE_RUN : RUN) : walkPace) * gymLog.boost) * Math.min(1, mag) * wxSpeed() * poolGame.pool.slow * snowman.speed * (mode === 'street' ? bukhan.pace(p) : interior?.pace?.(p) ?? 1); // (slower in the pool's water, rolling a big snowball, up a steep mountain path, or crawling in a room's tunnel)
    const fx = -Math.sin(moveRef.yaw), fz = -Math.cos(moveRef.yaw); // forward
    const rx = Math.cos(moveRef.yaw), rz = -Math.sin(moveRef.yaw); // right
    const pace = speed * (inStore ? 1 : PACE_K / (openParkHere()?.k || 1));
    const dx = (fx * my + rx * mx) * pace * dt;
    const dz = (fz * my + rz * mx) * pace * dt;
    let [nx, nz] = activeCollision.move(p.x, p.z, dx, dz, myR());
    if (mode === 'street') {
      p.x = THREE.MathUtils.clamp(nx, bounds.minX - 50, bounds.maxX + 50);
      p.z = THREE.MathUtils.clamp(nz, bounds.minZ - 50, bounds.maxZ + 50);
    } else {
      const bx = interiorLoaded().roomBox(interior.room), m = interior.store.open ? -2 : 0.5; // (an open park: past its edge is the street, updateOpenParks)
      p.x = THREE.MathUtils.clamp(nx, bx.x0 + m, bx.x1 - m);
      p.z = THREE.MathUtils.clamp(nz, bx.z0 + m, bx.z1 - m);
    }
    const targetRy = Math.atan2(dx, dz);
    let d = targetRy - me.root.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    me.root.rotation.y += d * Math.min(1, dt * 12);
    const anim = steady || (quiet && inStore && !riding) ? Math.min(STEADY_ANIM, (speed / walkPace) * STEADY_ANIM) : riding || running || inStore ? Math.min(1, speed / (riding ? rideSpeed() : inStore ? STORE_RUN : RUN)) : Math.min(WALK_ANIM, (speed / WALK) * WALK_ANIM); // (a hall with a show, the cathedral: the walk never looks like a run)
    speed01 = THREE.MathUtils.lerp(speed01, anim, Math.min(1, dt * 10));
  } else if (mag > 0.05 && boatTaxi.busy) { // walking round the boat taxi's deck (it carries you along)
    const speed = STORE_WALK * Math.min(1, mag);
    const fx = -Math.sin(moveRef.yaw), fz = -Math.cos(moveRef.yaw), rx = Math.cos(moveRef.yaw), rz = -Math.sin(moveRef.yaw);
    boatTaxi.walk((fx * my + rx * mx) * speed * dt, (fz * my + rz * mx) * speed * dt);
    speed01 = THREE.MathUtils.lerp(speed01, Math.min(1, speed / STORE_RUN), Math.min(1, dt * 10));
  } else if (autoWalk && routePoly?.length > 1 && guideHere() && !seated && !seoulDal.busy && !boatTaxi.busy && riding !== 3) {
    // Head for the route point about 2.5 m ahead (pure pursuit), on foot or by bike.
    const [tx, tz] = pointAhead(routePoly, p.x, p.z, 2.5);
    const ddx = tx - p.x, ddz = tz - p.z, dl = Math.hypot(ddx, ddz) || 1;
    const running = updateStamina(dt, input.run && !riding && !steadyWalk && !quiet, true);
    const speed = (riding ? rideSpeed() : (interior ? (running ? STORE_RUN : STORE_WALK) : running ? RUN : steady ? STEADY : WALK) * gymLog.boost) * wxSpeed() * snowman.speed * (interior ? 1 : bukhan.pace(p)), k = interior ? 1 : PACE_K;
    // Stuck on a wall corner? Side-step for a moment, then try again.
    let ux = ddx / dl, uz = ddz / dl;
    if (autoSide.t > 0) { autoSide.t -= dt; [ux, uz] = [ux * 0.3 - uz * autoSide.dir, uz * 0.3 + ux * autoSide.dir]; }
    const [nx, nz] = activeCollision.move(p.x, p.z, ux * speed * k * dt, uz * speed * k * dt, myR());
    const progressed = Math.hypot(nx - p.x, nz - p.z) > speed * k * dt * 0.3;
    autoSide.stuck = progressed ? 0 : autoSide.stuck + dt;
    if (autoSide.stuck > 0.5) { autoSide.stuck = 0; autoSide.t = 0.7; autoSide.dir = -autoSide.dir || 1; routePoly = null; routeTimer = 0; }
    p.x = nx; p.z = nz;
    let d = Math.atan2(ddx, ddz) - me.root.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    me.root.rotation.y += d * Math.min(1, dt * 8);
    speed01 = THREE.MathUtils.lerp(speed01, steady ? STEADY_ANIM : riding || running ? speed / (riding ? rideSpeed() : RUN) : (speed / WALK) * WALK_ANIM, Math.min(1, dt * 10));
  } else if (runwayUi.walking && mode === 'store') {
    speed01 = THREE.MathUtils.lerp(speed01, runwayStep(p, dt), Math.min(1, dt * 10));
  } else if (riding !== 3) {
    speed01 = THREE.MathUtils.lerp(speed01, seoulDal.pace * 0.45, Math.min(1, dt * 10)); // (0, or walking round Seoul Dal's gondola)
  }
  if (!seated) firstPerson.face(me.root); // (strafing, not turning)
  me.animate(dt, speed01 < 0.05 ? 0 : speed01, (!!seated && !seated.own) || !!ride || heli.busy);
  if (!riding && !seated && mode === 'street' && !boatTaxi.busy && !seoulDal.busy && (p.x !== px0 || p.z !== pz0)) weeklyTitles.walk(); // (on foot: the week's 🦶 steps)
  if (riding === 1 && mode === 'street' && garage.ride(Math.min(5, Math.hypot(p.x - px0, p.z - pz0)))) shop.toast(L(BIKE_TEXT.worn));

  // Ease round behind the character while walking (slowly, and not for a
  // moment after the player drags the view). An older follow swing turned at
  // once and fought the drag, and players got lost; see game/follow-cam.js.
  followCam.update(dt, { dragged: !!(look.dx || look.dy), moving: mag > 0.05 || !!autoWalk, can: canSteer && !stickTurning && turnBack.state !== 'turning' && !seoulDal.busy && riding !== 3, pace: speed01 });

  watch?.update(dt); // (an operator's view: I stand, unseen, where the watched player is)
  // Camera follow.
  // Keep the camera out of buildings: walk back from the player and stop
  // just before the first wall.
  // (people are smaller on the street with the 1/4 switch: the camera comes in by as much)
  const ck = mode === 'street' ? personK(me.root) : 1, aimK = mode === 'street' ? AIM_K : 1, camDist = mode === 'street' ? cam.dist * ck * CAM_K : cam.dist;
  const free = Math.cos(cam.pitch) * camDist; let horiz = free;
  const sy = Math.sin(cam.yaw), cy0 = Math.cos(cam.yaw);
  const wall = mode === 'street' && !sky.busy && !heli.busy && !boatTaxi.openView ? (d) => (byStream?.low ? streamCollision : collision).blocked(p.x + sy * d, p.z + cy0 * d, 0.3 * ck, true)
    : interior?.camBlocked ? (d) => interior.camBlocked(p.x + sy * d, p.z + cy0 * d) // the Namsan summit: stop short of the tower; the Curve Runway: short of the back wall
      : null;
  if (wall) {
    for (let d = ck; d <= horiz; d += 0.5 * ck) {
      if (!wall(d)) continue;
      // Find the wall to about 6 cm, so the distance glides instead of
      // jumping in half-metre steps as we walk (that read as shaking).
      let lo = d - 0.5 * ck, hi = d;
      for (let k = 0; k < 3; k++) { const m = (lo + hi) / 2; if (wall(m)) hi = m; else lo = m; }
      horiz = Math.min(horiz, Math.max(1.5 * ck, hi - 0.6 * ck));
      break;
    }
  }
  // In first, out only once the way has been clear for a moment: walking past
  // doorways and posts, the camera doesn't pump in and out. On the street both
  // glide: at once, the houses seemed to jump (Yozi 2026-12-30).
  // (the player's own zoom keeps its pace)
  if (horiz < free - 0.01) camSqueezed = true; else if (camHoriz > free * 0.97) camSqueezed = false;
  const glide = camSqueezed && mode === 'street' && QUARTER;
  if (horiz < camHoriz) { camHoriz += (horiz - camHoriz) * Math.min(1, dt * (glide ? 5 : 20)); camOutWait = glide ? 1 : 0.6; }
  else if ((camOutWait -= dt) <= 0) camHoriz += (horiz - camHoriz) * Math.min(1, dt * (glide ? 1.5 : 3));
  const cx = p.x + Math.sin(cam.yaw) * camHoriz;
  const cz = p.z + Math.cos(cam.yaw) * camHoriz;
  // Lower the camera with the distance so a close camera doesn't look straight down.
  const camRise = Math.sin(cam.pitch) * camDist * Math.min(1, camHoriz / free);
  const lift = alleyRise && wall && mode === 'street' ? alleyRise({ back: camHoriz, want: free, dist: camDist, rise: camRise, pitch: cam.pitch }) - camRise : 0;
  camUp = mode === 'street' ? camUp + (lift - camUp) * Math.min(1, dt * 2) : 0;
  let cy = p.y + ck * aimK + camRise + camUp;
  if (cam.pitch < 0.12) cy = Math.max(cy, p.y + 0.35 * ck); // looking up at the drones: not under the grass
  if (mode === 'street') { const gy = bukhan.y(cx, cz); if (gy) cy = Math.max(cy, gy + bukhan.camOver); } // (on Bukhansan the slope behind you is higher than you are: the camera stays over it, not inside the mountain)
  // (going toward the camera, it backs away with you at once: easing after you, it let you run up close)
  const nearer = (p.x - px0) * sy + (p.z - pz0) * cy0;
  if (nearer > 0 && nearer < 2) { camera.position.x += sy * nearer; camera.position.z += cy0 * nearer; }
  camera.position.lerp(tmp.set(cx, cy, cz), 1 - Math.exp(-dt * 12));
  if (mode === 'street') { const gy = bukhan.y(camera.position.x, camera.position.z); if (gy && camera.position.y < gy + bukhan.camOver) camera.position.y = gy + bukhan.camOver; } // (and on its way there: by a ledge of the steps the ground under it jumps)
  // Working out: look lower so your pose sits above the gym panel (more on a
  // tall phone screen, where the panel takes more of the height).
  gymLow += ((gymUi.open ? (innerHeight > innerWidth ? 1.7 : 1.1) : 0) - gymLow) * Math.min(1, dt * 6);
  if (beauty.beautyCam?.look) camera.lookAt(...beauty.beautyCam.look); // the mirror, or the face on the bed
  else camera.lookAt(p.x, p.y + (hatWorkshop.hatDraft || beauty.beautyCam ? 0.05 : (1.1 - gymLow) * ck * aimK + towerLook.lift(cam.pitch, camHoriz)), p.z); // workshop: character sits above the panel; Modu Tower: tilted up
  if (DEBUG_TOP) {
    camera.position.set(p.x, DEBUG_TOP, p.z + DEBUG_TOP * 0.35);
    camera.lookAt(p.x, 0, p.z);
  }

  cameraKit.update(); // (a viewfinder's zoom)
  firstPerson.update(p, !!seated); // (in your eyes, when on)
  if (noraebang.open) noraebang.camera(camera);
  seoulDal.camera(camera); // (in Seoul Dal's gondola, in the air: the view out)
  boardGames.camera(dt); // (a card game at a café table: in your eyes at your chair)
  grillTable.camera(dt); // (grilling: looking down over the table)
  arcadeGame.camera(dt); // (playing darts or bowling: at the throw line or behind the ball)
  if (screenGolf.playing) screenGolf.camera(dt); // (screen golf: behind the ball on the virtual hole)
  if (archery.playing) archery.camera(dt); // (archery: at your eye on the line, then behind the arrow)
  if (recurve.playing) recurve.camera(dt); // (and Olympic-style archery)
  surgeryView(); // (on the operating table: in your eyes, looking up at the team)
  if (ride?.kind === 'coaster') coasterCamera(dt); // (its own view: behind you on the track, or your seat)
  else if (ride?.pose) {
    rideCam.update(dt, ride.pose, ride.view === 'first', rideFxSoft, ride.kind === 'drop' ? 3.4 : ride.kind === 'wheel' ? 3.8 : 0, ride.top || 0, ride.view === 'scenic');
    me.root.visible = ride.view !== 'first';
    if (THRILL_RIDES.has(ride.kind)) rideThrill.update(dt, ride.kind, rideClock(), rideFxSoft, ride.view === 'first'); // (the swing's and the drop's speed)
  }
  const tSec = timer.getElapsed();
  umbrellaUp = umbrella.update();
  me.setUmbrella(umbrellaUp);
  if (!outdoors()) snowUniform.value = 0; // (no snow indoors, even on a material the street shares; a Han River park's lawn is outdoors)
  else if (snowUniform.value > 0 && tSec > snowCoverAt) { coverScene(scene); snowCoverAt = tSec + 10; }
  botanic.sky(dt, p); // (Seoul Botanic Park's garden: the street's weather)
  if (mode === 'street') {
    weather.update(dt, p.x, p.z);
    sun.position.copy(p).setY(0).add(weather.sunset.offset); // (low in the west at sunset: core/sunset-sky.js)
    sun.target.position.set(p.x, 0, p.z);
    const z = zones.update(camera, p.x, p.z, tSec);
    if (z !== currentZone) {
      currentZone = z;
      updateZoneLine(z);
    }
    updateGuide(p, dt);
    net.update?.(p.x, p.z); // switch area cells as we walk
  } else if (interior?.forest) updateGuide(p, dt);
  routeLine.update(dt);
  updateCarry();
  decorGame.tick(dt); // (fish in a tank at home)
  bodyPillow.tick(dt); // (a body pillow someone is hugging leaves its bed)
  decorGame.tankAway(p);
  updatePet(dt, p);
  if (fishingUi.open && !nearFishing(p)) fishingUi.close(); // walked away from the water
  if (loveLockUi.open && !loveLockUi.busy && (mode !== 'street' || namsanWalk.awayFromHeart(p))) loveLockUi.close();
  if (wishUi.open && (mode !== 'street' || !(wishUi.view === 'wish' ? wishSpot(p) : muralSpot(p)))) wishUi.close(); // walked away
  if (bukchonUi.open && (bukchonUi.view === 'jm' ? mode !== 'street' : bukchonUi.view === 'bosingak' ? mode !== 'street' || bellDistance(p) > 25 : bukchonUi.view === 'welcome' ? mode !== 'street' || !bukchonIn(p.x, p.z) : bukchonUi.view?.startsWith('craft:') ? mode !== 'store' : mode !== 'street' || !bukchonAct(p))) bukchonUi.close();
  if (interior?.turntable && music.on) interior.turntable.platter.rotation.y -= dt * 3.5; // 33⅓ rpm
  if (interior?.forest) interior.forest.mirror.me = me.root; // (the Mirror Pond)
  if (mode === 'store' && interior?.animate) interior.animate(dt, clubPulse()); // club lights, candles, the subway train
  if (mode === 'store') interior?.dartPins?.update(); // old darts come out of the wall boards
  basketTick(dt, p); // a basketball move places you
  skateTick(dt, p);
  if (riding !== 3 && !seated && !sky.busy && !heli.busy && !tunnel.busy && !seoulDal.busy && !namsanCable.busy && !boatTaxi.busy) updateSubway(dt, p, px0, pz0); // (the street ground under you, not in the balloon or the cable car)
  sky.update(dt);
  tunnel.update(dt);
  if (mode === 'store' && interior?.floorAt && !seated) p.y = interior.floorAt(p.x, p.z); // the summit plaza is up the hill
  poolGame.poolTick(dt, p, mag); // Olympic Park Pool: the water, a race, a dive
  updateMeal();
  picnic.tick(); // picnic mats on the park lawn
  frisbee.tick(dt); // playing fetch on the lawn
  snowman.tick(dt); // snowballs and snowmen
  ballparkCams.tick(dt); // Modu Ballpark's big screen
  gocheok.tick(dt);
  if (mode === 'store') interior?.see?.(p.x, p.z, camera.position.x, camera.position.z); // walk-in rooms turn see-through
  if (mode === 'store' && interior?.store.workshop === 'tarot') tarot.tarotTick();
  updateAction(p, tSec);
  mapView.tick(dt); // (draws again only when something moved: ui/map-view.js)
  minimap?.update(dt);

  streetTimer -= dt;
  if (streetTimer <= 0 && mode === 'street') {
    streetTimer = 0.4;
    const s = byStream?.low ? streams[byStream.i].name : nearestStreet(p.x, p.z); // down by the water: the stream's name
    if (s !== currentStreet) {
      currentStreet = s;
      updateStreetCard();
    }
  }

  const hk = ride ? null : honkKind(riding === 3 ? 0 : riding);
  if (hk !== shownHonk) {
    shownHonk = hk;
    $('honk-btn').hidden = !hk;
    if (hk) { $('honk-btn').textContent = hk === 'bell' ? '🔔' : '📯'; $('honk-btn').setAttribute('aria-label', L(HONK_TEXT[hk])); }
  }
  motionSound.update(dt, {
    walking: speed01 > 0.05 && !riding && !seated && !ride && !dancing,
    running: input.run && !stamina.tired && !steadyWalk && !quiet, // (walking only in a quiet place: its steps too)
    riding: ride ? 0 : riding,
    speed01,
    indoor: mode === 'store', small: QUARTER && mode === 'street',
  });
  // Event-based sync: send only when our state changed (moving, turning,
  // slowing to a stop; a teleport or a newcomer forces a send), plus a slow
  // heartbeat when idle. Presence already tracks who is online, so the
  // heartbeat only re-confirms the last position. Realtime services bill per
  // message and receiver, so standing still should cost almost nothing.
  lastSpotTimer -= dt;
  if (lastSpotTimer <= 0) { lastSpotTimer = 3; rememberSpot(); }
  sendTimer -= dt;
  idleTimer -= dt;
  if (sendTimer <= 0) {
    const sop = openParkHere(), [sx, sz] = myWorldSpot(); // (in an open park: in the street's metres, the people around are the street's)
    const st = {
      x: Math.round(sx * 100) / 100,
      z: Math.round(sz * 100) / 100,
      ry: Math.round((me.root.rotation.y + (sop ? sop.ry : 0)) * 100) / 100,
      s: Math.round(speed01 * 100) / 100,
    };
    if ((seated && !seated.own) || ride) st.sit = 1;
    if (ride?.kind === 'coaster') { st.cs = ride.train * 10 + ride.seat + 1; [st.x, st.z] = peerSpot(COASTER_OFF.x, COASTER_OFF.z); st.ry = 0; } // (others place us from the clock: nothing to send while we ride)
    if (teleports) st.tp = teleports;
    if (tarot.myTicket && interior?.store.workshop === 'tarot') st.tq = tarot.myTicket; // our place in the tarot café line
    if ((Math.abs(p.y) > 0.05 || seated) && ride?.kind !== 'coaster') st.y = Math.round(p.y * (sop?.k || 1) * 100) / 100; // on subway stairs (not on the coaster: others place us from the clock)
    sky.state(st); // flying, carried, on a roof
    heli.state(st); // an operator's helicopter: where it lands and when, flying it, riding in it
    if (riding) st.bk = riding;
    if (riding === 1) st.bv = rideCode(garage.rideSpec()); // which ride and skin
    if (skateTk && performance.now() - skateTk.at < 1500) st.tk = skateTk.code; // a skate park trick: others play it too
    if (seated?.duck != null) { st.db = seated.duck + 1; st.dbs = seated.duckSeat || 0; } // in a duck boat
    bumper.state(st); // in a bumper car, or in line for one
    rocking.state(st); // rocking in a rocking chair
    grillTable.state(st); // our meat on a grill table
    chairRoll.state(st); // rolling a chair on wheels
    iceRink.state(st); // on the ice: the skates, and a jump's tricks
    zooVisit.camels.state(st); // on a zoo camel: others seat us on its saddle
    arctic.state(st); // Rovaniemi: the elk charging at us, our huskies (game/arctic.js)
    seoulDal.state(st); // in Seoul Dal's gondola, or holding a waiting ticket
    namsanCable.state(st); // in the cable car: who shares my cabin
    boatTaxi.state(st); // on a boat taxi: others put a boat under us
    const duckRide = duckBoats.ride;
    if (duckRide) st.dr = duckRide.returning ? 1 : Math.ceil(duckRide.left) + 1; // steering it: seconds left + 1 (1 = heading back)
    if (riding === 3) { st.on = tandemDriver; st.seat = mySeat; }
    if (taxi.loaded && taxi.cabState()) st.cab = taxi.cabState(); // our taxi, for the people near (game/taxi.js)
    if (heldKind()) st.hd = heldKind();
    if (me.activityName) st.ac = me.activityName;
    if (boardGames.playing) st.bg = boardGames.playing; // in a board game: others see 🎲 over our head
    if (umbrellaOpen()) st.um = UMBRELLAS[umbrellaOpen()].net; // (its pattern: data/umbrellas.js)
    if (petCare.pet && !petIndoors()) st.pt = petCare.pet.id; // (not seen indoors)
    if (myScent) st.sc = myScent; // others show the perfume's effect next to us
    if (sop) st.mp = sop.item.store.id; // which open park our mat and frisbee (in its metres) are in
    if (picnic.sync) st.mt = picnic.sync; // our picnic mat on the park lawn
    if (picnic.foodSync) st.mf = picnic.foodSync; // dishes set out on it
    if (frisbee.sync) st.fb = frisbee.sync; // a frisbee throw on the lawn, played on everyone's screen
    if (snowman.sync && mode === 'street') st.sb = snowman.sync; // our snowballs and snowmen
    if (snowman.holdSync != null) st.sh = snowman.holdSync; // rolling one of them along
    if (snowman.grabSync) st.sg = snowman.grabSync; // holding on to a friend's
    if (snowman.duckSync && mode === 'street') st.sd = snowman.duckSync; // our snow ducks
    if (myWish) st.wl = encodeLantern(myWish); // our wish lantern on Cheonggyecheon, while it floats
    if (mode === 'store' && escapeRoom.mq) st.mq = escapeRoom.mq; // in an escape room with its own picture: where I look, for my team
    if (dining.meal?.mesh && interior) st.ml = mealSync(dining.meal, interior.seats, interior.store.products);
    const changed = !lastSent || st.cab !== lastSent.cab || st.x !== lastSent.x || st.z !== lastSent.z || st.ry !== lastSent.ry || st.s !== lastSent.s || st.sit !== lastSent.sit || st.y !== lastSent.y || st.bk !== lastSent.bk || st.bx !== lastSent.bx || st.bz !== lastSent.bz || st.bo !== lastSent.bo || st.bv !== lastSent.bv || st.db !== lastSent.db || st.on !== lastSent.on || st.seat !== lastSent.seat || st.hd !== lastSent.hd || st.um !== lastSent.um || st.pt !== lastSent.pt || st.ml !== lastSent.ml || st.mq !== lastSent.mq || st.sc !== lastSent.sc || st.tq !== lastSent.tq || st.mt !== lastSent.mt || st.mf !== lastSent.mf || st.sb !== lastSent.sb || st.sh !== lastSent.sh || st.sg !== lastSent.sg || st.sd !== lastSent.sd || st.wl !== lastSent.wl || st.tk !== lastSent.tk || st.bc !== lastSent.bc || st.br !== lastSent.br || st.bh !== lastSent.bh || st.bq !== lastSent.bq || st.fb !== lastSent.fb || st.tp !== lastSent.tp || st.fl !== lastSent.fl || st.cr !== lastSent.cr || st.wc !== lastSent.wc || st.cs !== lastSent.cs || st.cm !== lastSent.cm || st.dl !== lastSent.dl || st.cv !== lastSent.cv || st.dq !== lastSent.dq || st.ik !== lastSent.ik || st.ip !== lastSent.ip || st.bg !== lastSent.bg || st.he !== lastSent.he || st.hr !== lastSent.hr || st.gr !== lastSent.gr;
    // Flying (operators) is sent like walking, so others see us in the sky
    // (game/sky-flight.js; same send rates, no name tag or map dot).
    if (changed || idleTimer <= 0) {
      net.sendState(st);
      lastSent = st;
      idleTimer = config.netIdleInterval;
    }
    // Carrying passengers: send more often so their seats keep up.
    // In a crowd, less often (net/rate.js).
    let rate = passengers.size || bumper.driving ? 12 : sendRate({ peers: net.peers, base: running || riding ? config.netSendRateRun : config.netSendRate, budget: config.netRecvBudget, min: riding && onlineAll < config.netRideFloorUntil ? config.netSendRateRide : config.netSendRateMin });
    // Only strangers around on the street: slower (config.netSendRateStranger).
    if (!passengers.size && !bumper.driving && friendsOnlyMap && outdoors() && !friendNear()) rate = Math.min(rate, riding ? config.netSendRateStrangerRide : config.netSendRateStranger);
    sendTimer = 1 / rate;
  }

  const w = innerWidth, h = innerHeight;
  others.fences = petFences();
  // While the full map is open nothing behind it is seen: other players
  // only catch up four times a second (their dots on the map still move),
  // and the street's NPCs wait. Closing the map, everyone is where they are.
  mapPause += dt;
  const mapUp = mapView.open;
  camera.updateMatrixWorld(); // (this frame's camera for the name tags: set above, but three.js only rebuilds its matrix when drawing)
  gfx.watch((namsanCable.view?.camera || camera).matrixWorld.elements, now); gfx.setStill(!newYear?.on && weather.nightMix <= 0.05); // (phones: a moving view, or a show in the sky, keeps 60)
  gfx.setCalm(boardGames.panel.open); // (phones: a board game is a turn game, 30 even while cards are tapped)
  if (!mapUp || mapPause >= 0.25) { others.update(mapUp ? mapPause : dt, streetCam(), w, h); mapPause = 0; }
  heli.update(dt); // (after everyone has moved: the pilot and the passengers sit in it)
  if (iceRink.loaded) iceRink.after(); // (a skater led by a friend stays at their side)
  updateBuskMusic(p);
  liveStage.tick(p);
  if (openParkHere() && !mapUp) npcs.update(dt, streetCam(), w, h); // (the street's people walk on by the open park)
  // The street's sellers and staff: a park's, the night carts', the bungeoppang truck's, the dalgona cart's, the
  // Christmas markets', the farm stand's and the seed shop's. Indoors their name tags go, or they would hang over the room.
  if (mode === 'street') for (const o of (streetStaff = [hanParks.staffNear(p), nightCarts, bungeoTruck, dalgonaCart, xmasMarket, farm, seedShop].flatMap((g) => g.staffNear?.() ?? g))) placeLabels(o, camera, w, h);
  else if (streetStaff.length) { for (const o of streetStaff) for (const el of [o.tag, o.bubble]) if (el) el.style.display = 'none'; streetStaff = []; }
  squareTree?.update(dt, p, mode === 'street', camera, w, h); // the square's tree everyone decorates (and its names)
  if (newYear) { newYear.tick(dt, p, mode === 'street' && !mapUp); if (newYear.done()) newYear = null; } // the countdown at Modu Tower (game/newyear-tower.js)
  if (arctic.loaded) arctic.tick(dt, p, camera, w, h); // (the North Pole's people, fishing and Santa's roof)
  if (mode === 'street' && !mapUp) santaHunt?.update(dt, p, camera, w, h); else if (mode === 'store' && interior) santaHunt?.inside(interior.store.id, p, dt, camera, w, h, interior.scene, interior.exit); else santaHunt?.hide(); // Santa (game/santa-hunt.js), out on his street or in a shop
  if (mode === 'street' && !mapUp) todayPeople?.update(p, dt, camera, w, h); else if (mode === 'store' && interior) todayPeople?.inside(interior.store.id, p, dt, camera, w, h); else todayPeople?.hide(); // today's people (game/today-people.js)
  if (mode === 'street') drawnFloor.update(p);
  if (mode === 'street') { loadPalaceShow(p); updateEnclosures(p, dt); palaceShow?.update(dt, p, camera, w, h, placeLabels); jongmyoShow?.update(dt, p, camera, w, h, placeLabels); pungmul?.update(dt, p, camera); updateJongmyo(p, dt); updateBosingak(p, dt, w, h); if (!mapUp) { npcs.update(dt, camera, w, h); hanbokNpcs?.update(dt, camera, w, h); } gyeongnidan.update(p, dt, camera, w, h); naksan.update(p, dt, camera, w, h); neonAlley.update(p, dt, camera, w, h); cityHall.update(p, dt, camera, w, h); northWall.update(p); namsanWalk.update(p); nanji.update(p, dt); oksu.update(p, dt); hyeonchungwon.update(p, dt); bukhan.update(p, dt); mokdong.update(p); gimpo.update(p, dt); potatoMarket.update(p, dt); lanternParade.update(p, dt); templeLanterns.update(p, dt, camera, w, h); templeMonks.update(p, dt); folkYard.tick(dt, p, camera, w, h, placeLabels); if (busking.update(dt, p, camera, w, h, placeLabels) === 'tip') buskTip(); }
  else {
    templeLanterns.painter?.hideTags(); // (indoors: no lantern names over the room)
    busking.hideLabels(); palaceShow?.hideLabels(); jongmyoShow?.hideLabels(); bosingakShow?.hideLabels(); folkYard.hideLabels(); folkYard.closeAll();
    if (clerk) { clerk.ch.animate(dt, interior?.store.clerkRoams ? roamClerk(dt, p) : 0); placeLabels(clerk, camera, w, h); }
    for (const o of [trainer, barkeep, areaGuide, ...(interior?.readerNpcs || []), ...(interior?.vendorNpcs || [])]) if (o) { o.ch.animate(dt, o.speed || 0); placeLabels(o, camera, w, h); }
    if (interior?.vendorNpcs) greetAtStalls(p);
    for (const o of interior?.audienceNpcs || []) o.ch.animate(dt, 0); // (sitting: their 'sit' activity)
    for (const o of interior?.visitorNpcs || []) o.ch.animate(dt, 0); // (DDP Hall's visitors, standing)
    for (const o of interior?.patronNpcs || []) { o.ch.animate(dt, 0); placeLabels(o, camera, w, h); }
    subway.villain?.update(dt, camera, w, h); // (a noisy passenger on the train, game/subway-villain.js)
    interior?.massNpcs?.update(dt, camera, w, h); // (the cathedral's Mass)
    interior?.stageShow?.update(dt, camera, w, h); // (the Opera Theater's show)
    interior?.confession?.update(dt, camera, w, h); // (its confession room's priest)
    for (const o of Object.values(interior?.rideStaff || {})) { o.ch.animate(dt, 0); placeLabels(o, camera, w, h); } // (each ride's attendant)
    for (const o of interior?.riderNpcs || []) { o.ch.animate(dt, 0); placeLabels(o, camera, w, h); } // (guests on the rides)
    for (const o of interior?.coasterStaff || []) { o.ch.animate(dt, 0); placeLabels(o, camera, w, h); } // (the coaster's attendant) // (bar regulars; the label shows their speech bubbles)
    for (const o of interior?.listenerNpcs || []) o.ch.animate(dt, 0); // (the record café's listener, nodding)
    for (const o of interior?.studioNpcs?.all || []) { o.ch.animate(dt, 0); placeLabels(o, camera, w, h); } // (the yoga class, the reformer)
    listenBar.update(dt, p);
  }
  balloonClown.tick(dt, mode === 'store' && !!interior?.themepark && !interior.island, camera, w, h, placeLabels); // (the clown, and a balloon in hand losing its air)
  parkTickets.tick(dt, mode === 'store' && !!interior?.island, camera, w, h, placeLabels, p); // (the ticket guide at the island's gate)
  mirrorMaze.tick(me.root.position, mode === 'store' && !!interior?.themepark && !interior.island && !ride); // (the island is in the coaster's metres, not the maze's)
  zooVisit.tick(dt, p, camera, w, h); // (in the zoo: its visitors, its keeper, the carts)
  for (const g of [squareNpc, welcomeNpc]) {
    if (!g) continue;
    if (mode === 'street') { g.ch.animate(dt, 0); placeLabels(g, camera, w, h); }
    else for (const el of [g.tag, g.bubble]) if (el) el.style.display = 'none';
  }
  if (newsTags[0]?.visible) { const ts = performance.now() / 1000; for (const tag of newsTags) { if (!tag.parent?.visible) continue; tag.position.y = 3.75 + Math.sin(ts * 3.3) * 0.12; tag.userData.tick(ts); } }
  // Big screens: only the ones on camera are redrawn, the far ones less
  // often; far ones let their canvas go (WallScreen.sleep). Gangnam
  // Station's six were all redrawn 15 times a second, behind you too, and
  // each redraw sends the whole canvas to the graphics chip (walking out of
  // the station stuttered, Yozi 2026-11-25).
  if (wallScreens.length || billboard) screenView.setFromProjectionMatrix(screenViewM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  if (billboard) { const { x, z } = billboard.root.position, d = Math.hypot(x - p.x, z - p.z); billboard.update(dt, mode === 'street' && d < 300 && screenView.intersectsObject(billboard.screen) ? (d < 120 ? 15 : 5) : 0); } // (the square's, by the same rule)
  for (const ws of wallScreens) {
    const d = Math.hypot(ws.root.position.x - me.root.position.x, ws.root.position.z - me.root.position.z);
    if (mode === 'street' && d < 300) { if (ws.root.visible && screenView.intersectsObject(ws.screen)) ws.update(dt, d < 120 ? 15 : 5); }
    else if (d > 340) ws.sleep();
  }
  if (mode === 'store') interior.pets?.update(dt, me.root.position);
  guardPosition();
  tmp.set(p.x, p.y + 1.55 * personK(me.root), p.z).project(camera); // (p.y: up a hill, on stairs)
  const lx = (tmp.x * 0.5 + 0.5) * w, ly = (-tmp.y * 0.5 + 0.5) * h;
  myTag.style.transform = `translate(-50%, -100%) translate(${lx}px, ${ly}px)`;
  if (myLabel.bubble) myLabel.bubble.style.transform = `translate(-50%, -100%) translate(${lx}px, ${ly - 24}px)`;
  ginkgo.update(dt, p, mode === 'street' && !seated); // fallen ginkgo nuts, and the one under your foot
  xmasTrees?.update(dt, p, mode === 'street'); // Christmas baubles and lights on a few trees
  xmasStreets?.update(p, mode === 'street');
  streetLamps?.update();
  worldFlags?.update(p, mode === 'street');
  updateScents(dt);

  // The full map covers the screen, so there is nothing to see behind it:
  // the game keeps going but the 3D view is not drawn (Yozi, to keep phones cool).
  if (mapView.open || screenCovered(dt) || viewResting) { updateDelivery(); return; } // (and the textbook reader, the gallery game, the bag, MODUTALK: game/screen-covered.js)
  renderScenes(); // (the street, the room you're in, open parks: renderScenes)
  // Skip people too far away to see (core/far-people.js): after drawing, so
  // everyone's matrixWorld is this frame's; never your own character.
  if (activeScene === scene) farPeople.update(dt, scene, camera, me.root);
  // The canvas has an alpha channel (for the K-POP screen hole), but see-
  // through things (signs, glass) would leave it below 1 and let the page
  // show through: make every pixel opaque, then cut the hole.
  const gl = renderer.getContext();
  gl.colorMask(false, false, false, true);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.colorMask(true, true, true, true);
  renderer.resetState();
  if (kpopHole.visible) {
    renderer.autoClear = false;
    renderer.render(holeScene, camera);
    renderer.autoClear = true;
  }
  if (snapReq) { // photo booth: copy the frame now, before the buffer is cleared
    // The middle of the view, where the booth is (photo cells are 32:22).
    const src = renderer.domElement, W = src.width, H = src.height;
    const cw = Math.min(W, H * 1.1), ch = cw * 22 / 32;
    const c = document.createElement('canvas');
    c.width = Math.round(cw); c.height = Math.round(ch);
    c.getContext('2d').drawImage(src, (W - cw) / 2, Math.max(0, H * 0.52 - ch / 2), cw, ch, 0, 0, c.width, c.height);
    snapReq(c);
    snapReq = null;
  }
  if (frameReq) { const f = frameReq; frameReq = null; f(renderer.domElement); } // (screenshot button)
  ridePhoto?.afterRender(); // (the flume's photo: drawn off screen, after this frame)
  cameraKit.afterRender(); // (a photo taken through a viewfinder)
  updateDelivery();
  // The K-POP café's video, on the wall screen.
  placeKpopVideo(kpop.song && interior?.tv);
});

// The player sits BEHIND the canvas; while a song is on, the wall screen is
// drawn as a see-through hole, so the video shows only there and people in
// front of the TV still cover it. The player box is fitted to the screen's
// corners with a flat (2D) transform: no 3D transforms, which can drop video
// on iPhones.
const KPOP_W = 640, KPOP_H = 360;
// The hole: drawn after the café (depth-tested, so people in front of the
// TV still cover it), writing transparent black.
const holeMat = new THREE.MeshBasicMaterial({ color: 0x000000, blending: THREE.NoBlending });
holeMat.opacity = 0;
const holeScene = new THREE.Scene();
const kpopHole = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), holeMat);
kpopHole.visible = false;
holeScene.add(kpopHole);
let kpopLast = '';
function placeKpopVideo(tv) {
  let ok = !!tv;
  if (tv) {
    tv.screen.updateMatrixWorld();
    kpopHole.matrixAutoUpdate = false;
    kpopHole.matrix.copy(tv.screen.matrixWorld).multiply(new THREE.Matrix4().makeScale(tv.width, tv.screen.geometry.parameters.height, 1));
    kpopHole.matrixWorld.copy(kpopHole.matrix);
    const p = tv.screen.position, hw = tv.width / 2, hh = tv.screen.geometry.parameters.height / 2;
    const c = [[-hw, hh], [hw, hh], [-hw, -hh], [hw, -hh]].map(([dx, dy]) => { // TL, TR, BL, BR
      tmp.set(p.x + dx, p.y + dy, p.z).project(camera);
      if (tmp.z > 1) ok = false; // behind the camera
      return [(tmp.x * 0.5 + 0.5) * innerWidth, (-tmp.y * 0.5 + 0.5) * innerHeight];
    });
    const [tl, tr, bl, br] = c;
    const ex = [(tr[0] - tl[0] + br[0] - bl[0]) / 2, (tr[1] - tl[1] + br[1] - bl[1]) / 2];
    const ey = [(bl[0] - tl[0] + br[0] - tr[0]) / 2, (bl[1] - tl[1] + br[1] - tr[1]) / 2];
    const cx = (tl[0] + tr[0] + bl[0] + br[0]) / 4, cy = (tl[1] + tr[1] + bl[1] + br[1]) / 4;
    const k = 1.06; // a little bigger than the hole, so its edges never show the café
    const m = [ex[0] / KPOP_W * k, ex[1] / KPOP_W * k, ey[0] / KPOP_H * k, ey[1] / KPOP_H * k];
    m.push(cx - (ex[0] + ey[0]) / 2 * k, cy - (ex[1] + ey[1]) / 2 * k);
    const css = `matrix(${m.map((v) => v.toFixed(4)).join(',')})`;
    if (css !== kpopLast) { kpopLast = css; kpopVideo.style.transform = css; }
  }
  kpopHole.visible = ok;
  if (kpopLayer.hidden === ok) kpopLayer.hidden = !ok;
}

updateStreetCard();

// Test hooks (only with ?debug in the URL).
if (new URLSearchParams(location.search).has('debug')) {
  const sfxLog = [];
  for (const k of ['arrivalChime', 'doorOpen', 'doorClose', 'depart']) {
    const fn = sfx[k].bind(sfx);
    sfx[k] = () => { sfxLog.push([k, Date.now()]); fn(); };
  }
  window.__mk = {
    stampSpots: () => stampStands.items.map((i) => [i.stamp.id, +i.ux.toFixed(1), +i.uz.toFixed(1), +i.ry.toFixed(2)]),
    sfxLog: () => sfxLog.slice(),
    snow: (v) => { if (v != null) weather.pinnedSnow = v; return snowUniform.value; },
    weatherSet: (raw) => { weather.setSettings(raw); return weather.kind; },
    snowballs: () => snowman.sync, snowSet: (n, x, z) => snowman.debugSet(n, x, z), snowHold: () => snowman.holding, ducks: () => snowman.duckSync, holdFromBag: (kind) => { const i = bag.items.findIndex((e) => e.kind === kind); if (i < 0) return null; const e = held ? bag.swap(i, held) : bag.take(i); if (e) setHeld(e); return heldKind(); }, bagKinds: () => bag.items.map((e) => e.kind), snowSeenDucks: () => [...others.players.values()].map((q) => q.target?.sd ?? null), heldNow: () => heldKind(), blocked: (x, z, r) => collision.blocked(x, z, r), wear: (patch) => { myLook = { ...myLook, ...patch }; setLook(myLook); return myLook.head; }, snowSeen: () => [...others.players].map(([id, q]) => [id, !!q.hidden, q.target?.sb ?? null, q.target?.x, q.target?.sh ?? null]), pose: () => [me.activityName, +me.root.position.x.toFixed(2), +me.root.position.z.toFixed(2), snowman.busy, mode],
    emblem: () => emblemUi.show(),
    notice: (n) => chat.debugNotice(n),
    // Panels downloaded on first use (core/lazy-panel.js): __mk.panel('academy').show()
    panel: (k) => ({ kimchi: kimchiUi, japchae: japchaeUi, kimbap: kimbapUi, tteok: tteokUi, bibimbap: bibimbapUi, academy: academyUi, book: bookUi, sauna: saunaUi, ramen: ramenUi, order: orderUi, job: jobUi, photo: photoUi, claw: clawUi, batting: battingUi })[k],
    motion: () => ({ wind: !!motionSound.wind, engine: !!motionSound.engine, honk: shownHonk }),
    order: (i = 0) => orderFood(interior.store.products[i], false),
    mealBites: () => dining.meal?.bites ?? null,
    peerMeals: () => [...dining.peerMeals.values()].map((m) => [m.owner, m.bites, m.seat.plate]),
    plateSeat: () => interior.seats.findIndex((s) => s.plate),
    grillSeat: (i = 0) => { const q = (interior?.seats || []).filter((s) => s.grill)[i]; return q ? [q.x, q.z] : null; }, // (the i-th chair at a grill table: two to a table)
    grill: () => (grillTable.loaded ? { open: grillTable.open, me: grillTable.debug(), peers: grillTable.peerCount() } : null),
    grillDo: (what, i) => grillTable.ready().then((g) => g[what](i)),
    project: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; },
    myName: () => nickname,
    nightCarts: () => nightCarts.sites.map((o) => ({ built: !!o.built, shown: o.shown, spots: o.spots })),
    santa: () => santaHunt?.state() || null, santaCard: () => santaHunt?.preview({ pet: true, um: true, umOk: true }),
    bungeoTruck: () => bungeoTruck.state(), bungeoPin: (i) => bungeoTruck.pinTo(i), dalgona: () => dalgonaCart.state(), dalgonaUi: () => dalgonaCart.ui, xmasMarket: () => xmasMarket.state(),
    mapView: () => mapView,
    chatState: () => ({ privateChannel: !!net?.chatReady, user: !!cloud.user, guest: !!cloud.guest }),
    near: () => others.players.size, // people in my area cells (not the global count)
    onlineAll: () => onlineAll, // the server's count of everyone on the map (0: none yet)
    onlineToday: () => onlineToday, // accounts seen since midnight KST (0: unknown)
    enter: (id) => enterStore(storefronts.get(id)),
    clubSong: () => clubPulse()?.title, clubXmas: () => !!interiorCache.get(interior?.store?.id)?.xmas?.group.visible, // (for tests)
    fortune, // the fortune shops (game/fortune.js), for tests
    dance: danceAcademy, // Modu Dance Academy (game/dance-academy.js), for tests
    netRoomName: () => lastJoin?.[0] ?? null,
    escape: escapeRoom, escapeBook, // the escape room (game/escape-room.js) and its notebook page, for tests
    golf: screenGolf, // screen golf (game/screen-golf.js), for tests
    archery: () => ({ spot: map.landmarks.find((l) => l.type === 'archery'), playing: archery.playing, ...archery.state() }), // the archery range (game/archery-near.js), for tests
    recurve: () => ({ spot: map.landmarks.find((l) => l.type === 'recurve'), playing: recurve.playing, ...recurve.state() }), // the archery field (game/recurve-near.js), for tests
    openBeauty: (kind) => openBeauty(kind), // (the mirror panel without walking to the chair)
    cable: () => namsanCable.debug(),
    seoulDal: () => ({ busy: seoulDal.busy, y: +me.root.position.y.toFixed(2), at: [+me.root.position.x.toFixed(1), +me.root.position.z.toFixed(1)], coins: wallet.coins }),
    usedRack, // the second-hand rack (game/used-rack.js), for tests
    photos: () => photos.all().map((p) => ({ id: p.id, src: p.src, op: p.op, sent: p.sent })), // ride photos (core/ride-photos.js)
    potatoMarket, // Potato Market by Dongmyo (game/potato-market-near.js), for tests
    tandemRent, // Seoul Forest's tandem rental (game/tandem-rental-near.js)
    boatTaxi, // the Han River Boat Taxi (game/boat-taxi-near.js)
    nanji, // Haneul Park and the Nanji Campground (game/nanji-walk.js)
    oksu, // Dalmaji Park by Oksu Station (game/oksu-walk.js)
    hyeonchungwon, // Seoul National Cemetery (game/hyeonchungwon-walk.js)
    bukhan, // Bukhansan's Baegundae course (game/bukhansan-walk.js)
    gimpo, // Gimpo Airport (game/gimpo-walk.js)
    lanternParade, // the lantern parade (game/lantern-parade-near.js)
    templeLanterns, // lanterns on Jogyesa's canopy (game/temple-lanterns-near.js)
    cityHall, // Seoul Plaza's people (game/city-hall-near.js)
    wallet, // (tests stand in for the server: wallet.s, wallet.client)
    warmDoor: (id) => roomTips.warm(storefronts.get(id).store),
    enterDoor: (id) => roomTips.enter(storefronts.get(id)), // (through the door: a tip while a new room is built)
    stage: () => interior?.stageShow?.state ?? null, // the Opera Theater's show (core/stage-show.js)
    speed01: () => speed01, // 0 idle, about 0.5 walking, over 0.55 the run animation
    rooms: () => interiorCache.size, // rooms kept in memory (game/room-cache.js)
    gpuSweep: () => gpuJanitor.sweepNow(), // free textures not drawn for a minute (game/gpu-janitor.js)
    gpu: () => ({ ...renderer.info.memory, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
    fountain: () => ({ mix: +(weather.nightMix || 0).toFixed(3), jets: !!rainbowFountain.jets, visible: !!rainbowFountain.jets?.group.visible }),
    newYear: (t) => { if (t !== undefined) newYear?.set(t); return newYear?.now(); },
    fireworks: () => ({ mix: +(weather.nightMix || 0).toFixed(3), sky: !!fireworks.sky, visible: !!fireworks.sky?.points.visible, look: fireworks.look }),
    droneShow: () => { const sh = dronePark()?.show; return { night: +(sh?.night || 0).toFixed(3), drones: !!sh?.sky, lit: sh?.sky?.lit() || 0, sky: +(weather.nightMix || 0).toFixed(3), stamp: !!stampStands.items.find((i) => i.stamp.id === 'drone-show')?.up, pitch: +cam.pitch.toFixed(2) }; },
    openBank: () => bankGame.openBank(),
    investStub: (open = true) => { // (try 모두증권 without a server)
const SECTORS = { semi: [68400, 41250], ai: [135500, 52300], kpop: [58700, 17850], game: [86400, 23150], auto: [112000, 34900], battery: [214500, 61800], beauty: [47600, 12340], bio: [93200, 28450], bank: [19580, 9870], build: [14260, 6340], steel: [36150, 11720], energy: [44800, 25300], ship: [127500, 43650] };
      const START = { all: 1012.37, inv: 988.12 };
      for (const [sec, ps] of Object.entries(SECTORS)) ps.forEach((p, k) => { START[sec + (k + 1)] = p; });
      const themes = Object.keys(START).map((id, i) => ({ id, sector: /\d$/.test(id) ? id.slice(0, -1) : null, price: START[id], change: (((i * 37) % 13) - 6) / 100, news: i === 3 ? 2 : 0 }));
      const mine = { status: 'ok', coins: wallet.coins, ver: 0, moved: true, holdings: [{ theme: 'ai1', units: 12.5, cost: 1200000 }], orders: [{ id: 'o1', theme: 'semi2', side: 'buy', won: 50000, units: 0, status: 'pending', day: '2026-12-02', fill: '2026-12-02 12:00' }] };
      Object.assign(cloud, {
        investMarket: async () => ({ status: 'ok', open, day: '2026-12-02', at: '2026-12-02 10:30', next: '2026-12-02 12:00', mood: -0.574, mood_day: '2026-11-29', rumors: [{ theme: 'all', kind: 'macro', dir: 1, n: 1, from: '2026-12-02 10:30:00' }, { theme: 'beauty2', kind: 'co', dir: 1, n: 1, past: [1, -1, 1, 1], from: '2026-12-02 10:30:00' }, { theme: 'game1', kind: 'odd', dir: 0, n: 2, from: '2026-12-02 10:30:00' }, { theme: 'bank2', kind: 'big', dir: -1, n: 1, from: '2026-12-02 10:30:00' }, { theme: 'ship1', dir: -1, n: 1, from: '2026-12-02 10:30:00' }], results: [{ theme: 'kpop1', dir: 1, n: 1, truth: true }, { theme: 'semi1', dir: 1, n: 1, truth: false }], themes }),
        investNews: async () => ({ status: 'ok', at: '2026-12-02 10:30', items: [{ at: '2026-12-02 12:00', theme: 'beauty2', dir: 1, n: 1, truth: null }, { at: '2026-12-02 12:00', theme: 'ship1', dir: -1, n: 1, truth: null }, { at: '2026-12-02 10:30', theme: 'kpop1', dir: 1, n: 1, truth: true }, { at: '2026-12-02 10:30', theme: 'semi1', dir: 1, n: 1, truth: false }, { at: '2026-12-01 15:30', theme: 'bio1', dir: -1, n: 1, truth: false }, { at: '2026-12-01 13:30', theme: 'game2', dir: -1, n: 2, truth: true }] }), investMine: async () => mine,
        investHistory: async (id) => Array.from({ length: 30 }, (_, i) => ({ day: '', price: (START[id] || 10000) * (0.94 + Math.sin(i / 3 + (id || '').length) * 0.03 + i * 0.002), change: 0 })),
        investOrder: async () => ({ status: 'ok', coins: wallet.coins, ver: 0, day: '2026-12-02', at: '2026-12-02 12:00' }), investCancel: async () => ({ status: 'late' }),
      });
    },
    investOpen: () => invest.investUi?.open && document.querySelector('#invest-panel')?.textContent,
    bankStub: (open) => { cloud.bankStatus = async () => ({ open, min: 1000, max: 500000 }); }, // (test the operator form without a server)
    savingsStub: () => { cloud.savingsStatus = async () => ({ amount: 0, week: 0, next: '', weekly: true, got: 0, total: 0, last: 0, rate: 0.0005, cap: 0, rates: [[2, 0.05], [4, 0.06], [12, 0.08], [24, 0.1], [52, 0.13]], min: 10000, deposits: [] }); }, // (test the savings window without a server)
    bankOpen: () => bankGame.bankUi.open && document.querySelector('#bank-panel')?.textContent,
    forcePose: (n) => { debugPose = n || null; return me.activityName; },
    studio: () => ({ spots: interior?.stations?.studio?.map((s) => [s.x, s.z, s.kind, !!s.npc]) || null, instructor: instructor ? [instructor.ch.root.position.x, instructor.ch.root.position.z, instructor.ch.activityName] : null, npcs: interior?.studioNpcs?.all.map((o) => o.ch.activityName) || null, gym: interior?.stations?.gym?.map((s) => [s.x, s.z, s.kind]) || null, bar: interior?.stations?.benchBar?.[0]?.visible ?? null, spot: gymSpot && { ...gymSpot }, open: gymUi.open, kind: gymUi.kind, pose: gymUi.pose, ac: me.activityName, at: [+me.root.position.x.toFixed(2), +me.root.position.z.toFixed(2)] }),
    runwayRoom: () => enterRunwayRoom(), // (from DDP Hall)
    solo: () => net === SOLO, // out of multiplayer (your home, the confession room)
    homeVisit: () => ({ me: myId, ...(homeVisitsLoaded?.state || {}) }),
    // Tests stand in for the home visit server functions (047_home_visits.sql):
    // open_homes answers `homes`, home_guest_ok answers `ok`, the rest 'ok'.
    homeStub: (homes = [], ok = true) => {
      const real = cloud.call.bind(cloud);
      cloud.call = async (fn, args) => (fn === 'open_homes' ? { data: homes } : fn === 'home_guest_ok' ? { data: ok } : fn.startsWith('home_') ? { data: 'ok' } : real(fn, args));
    },
    rpcStub: (name, data) => { const real = cloud.call.bind(cloud); cloud.call = async (fn, args) => (fn === name ? { data } : real(fn, args)); }, // (any one server function, e.g. pet_bonds)
    openHomes: () => homeVisits().then((hv) => hv.openList(storefronts.get('forest-lane-apt'))),
    runwayFx: (tier, word) => runwayReact(me.root, tier, word),
    runwayLine: (on) => (on ? runwayUi.line.join() : runwayUi.line.leave()),
    runwayOpen: () => runwayUi.show(),
    runwayLineState: () => ({ ...runwayUi.line.status(), walking: !!runwayUi.game }),
    backOut: () => backToPark(), // (the runway or haunted house back to its hall or park)
    fronts: () => storefronts.items.map((i) => ({ id: i.store.id, x: +i.group.position.x.toFixed(2), z: +i.group.position.z.toFixed(2), ry: +i.group.rotation.y.toFixed(3) })),
    subway: () => ({ mode, y: +me.root.position.y.toFixed(2), exit: interior?.front?.subwayExit ?? null, train: interior?.subway?.train.phase ?? null, exits: allExits.map((e) => [e.at[0], e.at[1], e.ry]) }),
    subwayStairs: () => interior?.subway?.stairs.map((s) => ({ ...s })) ?? null,
    metro: () => subway.metro && { ...subway.metro, now: Date.now(), station: stationIndex(), mode: interior?.train ? 'train' : interior?.subway ? 'hall' : mode },
    doorsOpen: (t) => interior?.subway?.doorsOpen(t) ?? null,
    pickStop: (k) => pickStop(k),
    board: (t) => boardTrain(t, interior?.subway?.doorsOpen(t) || 0.5), // (tests/e2e/subway-ride-mp.mjs)
    trainNpcs: () => (interior?.train ? (interior.patronNpcs || []).length : null),
    forceVillain: (k) => { subway.forceVillain = k; },
    ghostTrain: (v) => { subway.forceGhost = v; }, // (tests/e2e/escape-train.mjs) // (undefined: back to the timetable's)
    villain: () => { const v = subway.villain; return v && { kind: v.kind, quiet: v.quiet, x: v.npc.ch.root.position.x, z: v.npc.ch.root.position.z }; },
    leave: () => leaveStore(),
    live: () => liveStage.voice?.debug() ?? null, liveVoice: () => liveStage.voice, // the live café's voice (game/live-voice.js)
    dartSpots: () => interior?.stations?.darts?.map((s) => [s.x, s.z]) ?? null, // the throw lines (game/darts-view.js)
    bowlLanes: () => interior?.stations?.bowling?.map((s) => ({ x: s.x, z: s.z, busy: s.busy, ball: s.ball.visible, rows: s.screen.rows })) ?? null, // lanes and their screens (core/activity-rooms.js)
    listenStations: () => interior?.stations?.listening?.map((s) => [+s.x.toFixed(2), +s.z.toFixed(2), !!s.taken]) ?? null,
    listening: () => ({ id: listenBar.listening, pos: listenBar.position, ac: me.activityName, music: music.on }),
    seats: () => (mode === 'street' ? streetSeats : interior?.seats || []).length, // (on the street: picnic mats come last)
    sit: (i) => sitDown((mode === 'street' ? streetSeats : interior.seats)[i]),
    seated: () => !!seated,
    boardWatch: () => boardGames.watching, // other people's board games I can see on their tables (game/board-games.js)
    bodyProfile: (px = 0.25) => { const v = new THREE.Vector3(), bins = {}; me.root.updateMatrixWorld(true); me.root.traverse((m) => { if (!m.isSkinnedMesh || !m.visible) return; const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); m.localToWorld(v); me.root.worldToLocal(v); const k = Math.round(v.z * 50) / 50; const b = bins[k] || (bins[k] = [9, -9]); if (Math.abs(v.x) < px && v.y < 0.7) { b[0] = Math.min(b[0], +v.y.toFixed(3)); b[1] = Math.max(b[1], +v.y.toFixed(3)); } } }); return bins; },
    sitNear: (x, z, key) => { const all = (mode === 'street' ? [...streetSeats, ...hanParks.seats] : interior?.seats || []).filter((q) => !key || q[key]); let b = null, bd = Infinity; for (const q of all) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = q; } } if (b) { moveMeTo(activeScene, b.stand[0], b.stand[1], b.ry); sitDown(b); } return b && [b.x, b.z]; },
    seatInfo: () => seated && { x: +me.root.position.x.toFixed(2), y: +me.root.position.y.toFixed(3), z: +me.root.position.z.toFixed(2), ry: me.root.rotation.y, seat: [seated.x, seated.z, seated.y ?? null] },
    stand: () => standUp(),
    rockSeat: (key = 'rock') => { const s = interior?.seats?.find((q) => q[key]); return s && [s.x, s.z]; }, // the rocking chair (or 'swing': hammock) here (game/rocking.js)
    rockTip: (key = 'rock') => { const s = interior?.seats?.find((q) => q[key]); const g = s?.rock.piece.mesh, sw = s?.rock.swing, rig = seated?.rock ? me.root.children.find((c) => c.isGroup && c.rotation.order === 'YXZ') : null; return g ? (sw ? [g.userData.swing?.rotation.z ?? null, rig ? rig.rotation.z : null] : [g.rotation.x, rig ? rig.rotation.x : null]) : null; }, // [chair or hammock, my body] (radians)
    tarot: () => ({ seats: interior?.seats?.map((s) => [s.x, s.z, s.table ?? null, !!s.wait]), turn: tarot.tarotTurn, ticket: tarot.myTicket, readers: 1 + (interior?.readerNpcs?.length || 0), offer: tarot.tarotOffer() && { ...tarot.tarotOffer() }, state: tarot.tarotUi.loaded && tarot.tarotUi.state && { topic: tarot.tarotUi.state.topic, picked: [...tarot.tarotUi.state.picked], pair: tarot.tarotUi.state.pair && { ...tarot.tarotUi.state.pair } } }),
    bone: (n) => { const b = me.root.getObjectByName(n); if (!b) return null; const v = b.getWorldPosition(new THREE.Vector3()); me.root.worldToLocal(v); return [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]; },
    bookShelf: (section) => bookUi.showShelf(section),
    bookStations: () => interior?.stations?.books?.map((st) => ({ ...st })) ?? null,
    readBook: (id, page = 0) => { bookPages[id] = page; bookUi.read(id); },
    action: () => action?.label || null,
    choices: () => action?.opts?.map((o) => o.label) || null,
    clerkAt: () => { const c = parkClerk(); return c ? [c.ch.root.position.x, c.ch.root.position.z] : null; },
    productsAt: () => (hanPark() || interior)?.products?.map((pr) => [pr.pos.x, pr.pos.z]) ?? null,
    act: () => action?.run(), clawSpots: () => interior?.stations?.claw, stations: () => interior?.stations, noraebang: () => noraebang,
    pick: (i) => (action?.opts ? action.opts[i] : action)?.run(),
    room: () => ({ mode, id: interior?.store?.id ?? null, front: interior?.front?.store?.id ?? null }),
    tags: () => [...others.players.values()].map((q) => q.tag?.style.display !== 'none'), // (other players' name tags on screen)
    outside: () => { const q = myPlace(); return { out: outdoors(), x: +q.x.toFixed(2), z: +q.z.toFixed(2) }; }, // (the map and the operators' live view)
    dartPins: () => [...(interior?.dartPins?.byWho.values() || [])].map((e) => [e.board, e.color, e.pins.length]),
    decor: () => decorGame.decor?.items.length ?? -1,
    tvVisit: () => decorGame.tvVisiting(), // the TV installer: 'in', 'work', 'out' or null (game/tv.js)
    carrySpot: () => ({ footprint: decorGame.footprint(), grid: decorGame.grid() }), // (carrying at home: green or red under the piece, squares on the floor)
    walkPet: () => (petCare.pet ? [...petCare.pet.root.position.toArray(), ...me.root.position.toArray()].map((v) => +v.toFixed(2)) : null), // the pet out with me, then me: x, y, z each
    tableFood: () => (decorGame.decor?.items || []).reduce((n, i) => n + (i.mesh?.getObjectByName('table-food')?.children.filter((o) => o.geometry?.type !== 'SphereGeometry').length || 0), 0), // the things set out on the tables in this home (game/table-food.js)
    decorAt: () => decorGame.decor?.items.map((i) => [i.id, +i.x.toFixed(2), +i.z.toFixed(2), i === decorGame.decor.carry, +(i.mesh?.scale.y ?? 1).toFixed(3), !!i.on]) ?? null,
    roomLit: () => +(decorGame.decor?.built.scene.children.find((o) => o.isHemisphereLight)?.intensity ?? -1).toFixed(2), // (the room's sky light: low when the lights are off, game/home-lights.js)
    roomSize: () => (interior?.room ? [interior.room.w, interior.room.d] : null), // (a home's size by its level)
    riding: () => riding,
    heli: () => heli, // (the operators' helicopter: tests/e2e and screenshots)
    tunnel: () => tunnel, // (the operators' tunnel: tests/e2e and screenshots)
    sky: () => ({ sky, me }), // (the flight and our character: tests/e2e and screenshots)
    skyPieces: () => { const out = []; me.root.traverse((o) => { if (o.userData.skyPiece) { const v = o.getWorldPosition(new THREE.Vector3()); me.root.worldToLocal(v); let vis = true; for (let q = o; q; q = q.parent) vis &&= q.visible; out.push([o.userData.skyPiece, vis, ...v.toArray().map((n) => +n.toFixed(2))]); } }); return out; },
    cam: (o) => Object.assign(cam, o),
    graphics: () => gfx.state(),
    sceneRef: () => scene,
    cameraRef: () => camera,
    frustumClass: () => THREE.Frustum,
    renderInfo: () => { let tris = 0; scene.traverseVisible((o) => { if (o.isMesh && o.geometry) { const g = o.geometry; const n = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += n * (o.isInstancedMesh ? o.count : 1); } }); return { calls: renderer.info.render.calls, frameTris: renderer.info.render.triangles, sceneTris: Math.round(tris), geometries: renderer.info.memory.geometries }; },
    ride: (k) => setRiding(k),
    groundAt: (x, z) => streetY(x, z), seoulMap: () => map, // (how high the street is, and the joined map)
    place: (x, z) => me.root.position.set(x, 0, z),
    parkStaff: () => Object.keys(interior?.rideStaff || {}),
    parkRide: () => ({ ride: ride && ride.kind !== 'coaster' ? { kind: ride.kind, seat: ride.seat, phase: ride.phase, view: ride.view, roll: +(ride.pose?.roll || 0).toFixed(3) } : null, at: [+me.root.position.x.toFixed(2), +me.root.position.y.toFixed(2), +me.root.position.z.toFixed(2)], phase: Object.fromEntries(Object.keys(RIDE_CYCLE).map((k) => [k, ridePhase(k, Date.now() / 1000)])), wheelOpen: wheelDoorOpen(wheelBottom(Date.now() / 1000), Date.now() / 1000), locked: !!ride?.locked }),
    coaster: () => ({ ride: ride?.kind === 'coaster' ? { train: ride.train, seat: ride.seat, view: ride.view, phase: ride.phase } : null, fov: +camera.fov.toFixed(1), boarding: boarding(coasterNow()), pass: ridePass(), at: [+me.root.position.x.toFixed(2), +me.root.position.y.toFixed(2), +me.root.position.z.toFixed(2)], staff: interior?.coasterStaff?.length ?? 0 }),
    look: () => currentLook,
    camYaw: () => +cam.yaw.toFixed(3),
    camPos: () => camera.position.toArray().map((v) => +v.toFixed(2)),
    surgery: () => startSurgery(myLook), // (in a clinic: the operating scene without paying)
    surgeryT: (t) => { if (beauty.surgery) beauty.surgery.t = t; return beauty.surgery?.t ?? null; },
    mirror: () => { Object.assign(cam, { dist: 2.6, pitch: 0.12 }); me.root.rotation.y = cam.yaw; }, // close-up, facing the camera
    pets: () => interior?.pets?.list.map((p) => [p.name, p.state, +p.root.position.x.toFixed(2), +p.root.position.z.toFixed(2)]) ?? null,
    npcs: () => npcs.list.map((o) => [o.name, o.ch.root.position.x, o.ch.root.position.z, o.zone]),
    peers: () => [...others.players.values()].map((p) => ({ id: p.id, name: p.name, model: p.model, ...p.target, x: p.ch.root.position.x, z: p.ch.root.position.z, drawnY: p.ch.root.position.y, shown: !p.hidden && p.ch.root.visible && p.ch.root.parent === activeScene, pet: p.pet ? { id: p.pet.id, x: p.pet.root.position.x, z: p.pet.root.position.z, visible: p.pet.root.visible } : null })),
    goto: (x, z, ry = 0) => moveMeTo(activeScene, x, z, ry),
    taxi: (x, z, label = 'test') => rideTaxi({ x, z, label }),
    skate: () => ({ in: inSkate, y: +skateY.toFixed(2), air: skater.air, grind: !!skater.grind, combo: skater.comboPts, riding, type: garage.current.type, at: [+me.root.position.x.toFixed(1), +me.root.position.z.toFixed(1)], ry: +me.root.rotation.y.toFixed(2) }),
    poolBoard: () => interior?.boardCanvas?.toDataURL(),
    pool: () => ({ act: poolGame.pool.act, mode: poolGame.pool.mode?.kind || null, y: +me.root.position.y.toFixed(2), at: [+me.root.position.x.toFixed(1), +me.root.position.z.toFixed(1)], swim: poolGame.wearingSwim(), tube: poolGame.pool.tube, race: poolGame.pool.mode?.race ? { t: +poolGame.pool.mode.race.t.toFixed(2), x: +poolGame.pool.mode.race.x.toFixed(1), v: +poolGame.pool.mode.race.v.toFixed(2), done: poolGame.pool.mode.race.done } : null, log: { ...poolGame.poolLog.s } }),
    peerTricks: () => [...others.players.values()].map((o) => [o.tk || '', +o.ch.root.position.y.toFixed(2)]),
    rideOn: (id) => { if (id) { garage.s.own.includes(id) || garage.s.own.push(id); garage.use(id); } setRiding(0); setRiding(1); },
    face: (ry) => { me.root.rotation.y = ry; cam.yaw = ry + Math.PI; },
    duckBoard: (i) => boardDuck(i),
    duckGo: () => startDuckRide(),
    bumper: () => bumper.debug(),
    iceRink, // Mokdong Ice Rink (game/ice-rink.js), for tests
    arctic, // the North Pole special (game/arctic.js), for tests
    mokdong, // its outside (game/mokdong-near.js)
    botanic, // Seoul Botanic Park (game/botanic-near.js)
    royalTombs, // Seonjeongneung's visitors (game/seonjeongneung-near.js)
    bumperBoard: () => bumper.board(),
    duck: () => { const duckRide = duckBoats.ride; return duckRide && { x: +duckRide.x.toFixed(2), z: +duckRide.z.toFixed(2), ry: +duckRide.ry.toFixed(2), kx: +duckRide.knock.vx.toFixed(2), kz: +duckRide.knock.vz.toFixed(2) }; },
    duckBoats: () => { const hp = hanPark(), f = hp?.frame; return hp?.ducks?.map((d) => { const [x, z] = f ? f.toWorld(d.g.position.x, d.g.position.z) : [d.g.position.x, d.g.position.z]; return [+x.toFixed(2), +z.toFixed(2), +d.g.rotation.z.toFixed(3)]; }); }, // (a park on the street: in the street's metres)
    hanPark: () => { const hp = hanPark(); return hp ? { id: hp.store.id, street: !!hp.street, ry: hp.frame?.ry ?? null, docks: hp.ducks?.map((d) => (hp.frame ? hp.frame.toWorld(d.home.x, d.home.z + 2.2) : [d.home.x, d.home.z + 2.2])) || [] } : null; },
    doorOf: (id) => { const it = storefronts.get(id); return [it.door.x, it.door.z, it.group.rotation.y]; },
    stores: () => storefronts.items.map((i) => i.store.id),
    storePos: () => storefronts.items.map((i) => [i.store.id, +i.group.position.x.toFixed(1), +i.group.position.z.toFixed(1)]),
    zones: () => zones.items.map((i) => [i.zone.id, i.x, i.z]),
    zoo: () => zooVisit.zoo, // Children's Grand Park's zoo (core/zoo.js), while you're in it
    zooVisit: () => zooVisit,
    boards: () => noticeBoards.map((b) => [b.board, b.x, b.z]),
    royal: () => palaceShow?.royalSpot() ?? null, // where the royal procession is
    palace: () => palaceShow, // (debug: the palace performers)
    pungmul: () => pungmul, // (debug: the pungmul troupe on Olympic Park's Peace Plaza)
    me: () => [me.root.position.x, me.root.position.z, me.root.rotation.y, cam.yaw],
    clerk: () => (clerk ? [clerk.ch.root.position.x, clerk.ch.root.position.z] : null),
    product: (i) => shop.openProduct(interior.products[i].product),
    held: () => held && { ...held },
    perfumeIds: () => [...perfumes.keys()],
    ginkgo: () => ginkgo, xmasTrees: () => xmasTrees?.state(), xmasStreets: () => xmasStreets?.state(), worldFlags: () => worldFlags?.state(), squareTree: () => squareTree?.state(), boardShow: (b) => boardUi.show(b), // (tests/e2e/report-posts.mjs)
    scentNow: () => myScent, // (tests/e2e/ginkgo.mjs)
    holdNew: (h) => holdNew(h),
    takeout: (i = 0) => orderFood(interior.store.products[i], true),
    giveCoins: (n) => { wallet.add(n, { k: 'ledger.gift' }, { r: 'test' }); refreshWallet(); },
    giveMat: () => bag.add({ kind: 'gift', sips: 1, name: 'Picnic mat', icon: '🧺', g: 'mat' }),
    giveFrisbee: (q) => bag.add({ ...newFrisbee(), ...(q != null ? { q } : {}) }),
    frisbee: () => [frisbee.phase, frisbee.streak, frisbee.lying, frisbee.face], frisbeePeers: () => frisbee.peerPhases(),
    givePet: (id) => { inventory.add(id); setPet(id); },
    giveItem: (id) => { const r = inventory.add(id); labelDecor(); return r; },
    petShown: () => (petCare.pet ? petCare.pet.root.visible : null),
    face: (ry) => { me.root.rotation.y = ry; },
    bagTab: (tab) => (tab === 'closet' ? (bagUi.hide(), styleUi.show()) : (styleUi.hide(), bagUi.show(tab))), // (the wardrobe is 🪞 Style now)
    heldKind: () => heldKind(),
    scent: () => myScent,
    kpop: () => kpop.song && { id: kpop.song.id, at: Math.round(kpop.position) },
    quest: () => quests.active && { ...quests.active, ready: quests.ready(questCtx()), left: quests.left },
    guide: () => squareNpc && [squareNpc.ch.root.position.x, squareNpc.ch.root.position.z, squareNpc.ch.root.rotation.y],
    welcomeGuide: () => welcomeNpc && [welcomeNpc.ch.root.position.x, welcomeNpc.ch.root.position.z, welcomeNpc.ch.root.rotation.y],
    onboard: () => onboard,
    billboard: () => billboard && [billboard.root.position.x, billboard.root.position.z],
    onSquare: () => !!onSquare(),
    hiring: () => hiringPlaces,
    delivery: () => deliveryGame.delivery && { ...deliveryGame.delivery, left: (deliveryGame.delivery.until - performance.now()) / 1000 },
    supportPosters: () => supportPlaces,
    adSpots: () => adPosters.spots.map((s) => [s.id, Math.round(s.front.x), Math.round(s.front.z), s.front.nx, s.front.nz]),
    boards: () => noticeBoards.map((b) => [b.board, b.x, b.z]),
    wallScreens: () => wallScreens.map((w) => [w.root.position.x, w.root.position.y, w.root.position.z, w.root.rotation.y, w.asleep ? 0 : w.tex.image.width]),
    billboardFrame: () => billboard?.canvas.toDataURL('image/png'),
    look: () => ({ ...currentLook }),
    setLook: (patch) => setLook({ ...currentLook, ...patch }),
    fish: () => ({ ...fishBag.c }),
    addFish: (id) => fishBag.add(id),
    fishDex: () => ({ ...fishDex.c }),
    fishing: () => fishingUi.state,
    spots: () => hanPark()?.fishing?.map((f) => [f.x, f.z]) || null,
    contestVs: () => fishContest.vs, // (the VS banner's names, or null)
    contest: () => fishContest.state, // (a fishing contest with a friend: game/fish-contest.js)
    contestCatch: (id) => fishContest.caught({ id }), // (as if I landed that fish by hand)
    ramenSpot: () => hanPark()?.ramen && [hanPark().ramen.x, hanPark().ramen.z],
    fishBuySpot: () => hanPark()?.fishBuy && [hanPark().fishBuy.x, hanPark().fishBuy.z],
    baitSpot: () => hanPark()?.bait && [hanPark().bait.x, hanPark().bait.z],
    baitOn: () => ({ bait: fishBait.fishing.bait?.id || null, left: fishBait.fishing.left }),
    music: () => ({ on: music.on, track: music.track.id, season: music.season?.length || 0 }), // (season: the carols, game/carol-music.js)
    roomPets: () => (interior?.pets?.list || []).map((q) => [q.mine || q.name, +q.root.position.x.toFixed(2), +q.root.position.z.toFixed(2), +q.root.position.y.toFixed(2), q.den?.phase || '']), petDens: () => interior?.pets?.toDens?.() ?? 0, petWelcome: (i, text) => { const q = interior?.pets?.list?.[i]; interior?.pets?.welcome?.(q, text, me.root.position, me.root.rotation.y); return q?.kind; }, petTrick: (i, name, says) => { const q = interior?.pets?.list?.[i]; return !!interior?.pets?.trick?.(q, name, () => ({ x: me.root.position.x, y: me.root.position.y, z: me.root.position.z, ry: me.root.rotation.y }), says); }, // the animals in this room (a pet café's, or mine at home: game/home-pets.js)
    pet: () => { const pet = petCare.pet; return pet && { id: pet.id, x: pet.root.position.x, y: +pet.root.position.y.toFixed(2), z: pet.root.position.z, visible: pet.root.visible }; },
    petPoop: () => { const pet = petCare.pet; if (pet) pet.since = pet.poopAt; },
    poops: () => petCare.poopTimers.list.map((x) => ({ ...x, x: petCare.poops.get(x.id)?.x, z: petCare.poops.get(x.id)?.z })),
    poopTime: (s) => petCare.poopTimers.list.forEach((x) => { x.left = s; }),
    coins: (n) => (n == null ? wallet.coins : wallet.add(n - wallet.coins, undefined, { r: 'test' })),
    bagList: () => bag.list(),
    bagAdd: (e) => bag.add(e), // e2e: letter paper without a shop trip
    cameraKit, product: (i = 0) => { shop.store = interior.store; shop.openProduct(interior.store.products[i]); }, hold: (e) => setHeld(e), holdCam: (c) => { const i = bag.items.findIndex((e) => e.kind === 'camera' && e.c === c); const e = i < 0 ? null : held ? bag.swap(i, held) : bag.take(i); if (e) setHeld(e); return !!e; }, fov: () => camera.fov, meVisible: () => me.root.visible, // e2e: cameras (game/camera.js)
    items: () => inventory.list(),
    toClerk: () => { const c = clerk.ch.root.position; me.root.position.set(c.x, 0, c.z - 1.2); },
    owns: (id) => inventory.has(id),
    gifts: () => ({ out: gifts.out.size, cards: gifts.cards().length }),
    friendsOnly: (on) => { friendsOnlyStreet = !!on; net.refilter?.(); }, // e2e: the street's friends-only rule in a test room
    giftFriends: (names) => chat.testFriends(names), // e2e: friends for gifts without making real friends on the server
    turntable: () => interior?.turntable && [interior.turntable.x, interior.turntable.z],
    blocked: (x, z, r = PLAYER_R) => collision.blocked(x, z, r),
    stream: () => ({ y: +me.root.position.y.toFixed(2), low: !!byStream?.low, stair: !!byStream?.stair, street: currentStreet?.en || null }),
    route: (ax, az, bx, bz) => planRoute(ax, az, bx, bz),
    guideTo: (id) => guideToPlace({ store: id }),
    guiding: () => !!guide,
    routeCheck: (ax, az) => storefronts.items.map((it) => {
      const t0 = performance.now();
      const poly = planRoute(ax, az, it.door.x, it.door.z);
      const ms = Math.round(performance.now() - t0);
      let bad = 0, worst = null;
      for (let i = 1; i < poly.length; i++) {
        const [x1, z1] = poly[i - 1], [x2, z2] = poly[i];
        const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.5);
        for (let k = 0; k <= n; k++) { const x = x1 + (x2 - x1) * k / n, z = z1 + (z2 - z1) * k / n; if (collision.blocked(x, z, 0.2)) { bad++; worst ||= [Math.round(x), Math.round(z), i, poly.length]; } }
      }
      return [it.store.id, bad, worst, ms, poly.length];
    }),
    missions: () => daily.missions.map((m) => ({ ...m })),
    people: () => todayPeople, // today's people (game/today-people.js)
    garage: () => garage,
    bikeShop: (id) => openBikeShop(id || 'pedal'),
    ride: (k) => setRiding(k),
    mission: (type, target, info) => missionEvent(type, target, info),
    hold: (kind) => setHeld(kind ? { kind, sips: 3, name: 'Test' } : null), // (a coffee or a snack in hand: story-playthrough)
    storeProducts: () => (interior?.store.products || []).map((x) => ({ id: x.id, ingredient: x.ingredient || null })),
    buy: (id) => { const p = interior?.store.products?.find((x) => x.id === id); return !!p && shop.onBuy(p, coinsFor(p.price)); }, // (a stall's thing, as its buy button does: story-playthrough)
    arcade: () => arcadeGame.arcade, brawl: () => arcadeGame.brawl(), strike: () => arcadeGame.strike(), watching: () => arcadeGame.watching(), brawlTv: () => arcadeGame.brawlTv()?.state ?? null, ballpark: () => (ballparkCams.loaded ? ballparkCams.state() : null), gocheok: () => (gocheok.loaded ? { ...gocheok.state(), at: me.root.position.toArray(), tap: gocheok.tap } : null), ballparkHit: (team) => ballparkCams.teamHit(team), ballparkSnap: () => (ballparkCams.loaded ? ballparkCams.snap() : null),
    loveLock: (view) => loveLockUi.show(view),
    lockPair: (from, name, m) => loveLockUi.onPair(from, name, m), // (e2e: a friend's message about a lock for two)
  };
}
// Reloaded in Rovaniemi: back there, not to Seoul (game/arctic.js resume).
try { if (localStorage.getItem('mkarctic.here') && !location.search.includes('region=')) arctic.ready().then((a) => a.resume(() => enterStore(storefronts.get('modu-air-north')))); } catch { /* storage blocked */ }
// In a test room, &escape=cheshire sets me down in the tea house at once.
if (testRoom && new URLSearchParams(location.search).get('escape') === 'cheshire') {
  enterStore(storefronts.get('cheshire-tea-escape'));
}
if (WATCH) import('./game/watch.js').then(({ createWatch }) => {
  watch = createWatch({
    cfg: config.net, roomId, get me() { return me; }, get others() { return others; }, get mode() { return mode; },
    get openPark() { return !!openParkHere(); }, get roomHere() { return interior?.store?.id || null; },
    toHere: (x, z) => { const op = openParkHere(); return op ? parkLocal(op, x, z) : [x, z]; }, groundY: (x, z) => streetY(x, z),
    isStreet: (id) => id === 'street' || !!storefronts.get(id)?.store.hanpark || !!storefronts.get(id)?.store.carts, isEscape: (id) => storefronts.get(id)?.store.workshop === 'escape',
    enterStore, leaveStore, goSolo: () => goSolo(activeScene), rejoin: () => joinRoom(`${roomId}-${interior.store.id}`, interior.scene), joinStreet: (x, z) => joinRoom(roomId, scene, { x, z }),
    frontOf: async (id, x, z) => {
      await loadInterior();
      const own = storefronts.get(id) || subway.frontOf(id, x, z), [, base, floor] = /^(.+)-(\d+)f$/.exec(id) || [];
      if (own) return own.store.category === 'home' ? null : own; // (never a home)
      const from = storefronts.get(base);
      if (from) return { ...from, store: roomKit().museumFloorStore(from.store, +floor) };
      const inner = [roomKit().HAUNT_STORE, SEA_STORE, RUNWAY_STORE].find((s) => s.id === id); // (rooms behind a room)
      const near = inner && storefronts.items.reduce((a, b) => (Math.hypot(b.door.x - x, b.door.z - z) < Math.hypot(a.door.x - x, a.door.z - z) ? b : a));
      return inner ? { ...near, store: inner, parkFront: near } : null;
    },
  });
  if (location.search.includes('debug')) window.__watch = watch;
}).catch((e) => console.warn('watch', e));
