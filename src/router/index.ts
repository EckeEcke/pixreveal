import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";
import { blogRoute, seoLandingRoutes } from "@/data/seoLandingMeta";
import GameOverView from "../views/GameOverView.vue";
import GameOverOnlineView from "../views/GameOverOnlineView.vue";
import GameOverPartyHostView from "../views/GameOverPartyHostView.vue";
import GameOverPartyPlayerView from "../views/GameOverPartyPlayerView.vue";
import GameOverDailyView from "../views/GameOverDailyView.vue";
import { useGameStore } from "@/stores/game";
import { useDailyStore } from "@/stores/daily";
import { useChannelStore } from "@/stores/channel";
import { usePartyStore } from "@/stores/party";
import { getOnlineGamePath, useOnlineStore } from "@/stores/online";

const router = createRouter({
  scrollBehavior(to, from, savedPosition) {
    if (to.path === "/blog" && to.hash) return { el: to.hash, top: 24 };
    return { top: 0 };
  },
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/",
      name: "home",
      component: HomeView,
      meta: {
        robots: "index, follow",
        title: "PixReveal – Free Online Pixel Art Party & Daily Guessing Game",
        description:
          "Play PixReveal for free in your browser: guess pixel art with friends, host a Jackbox-style party game, join online lobbies, or solve the daily challenge.",
        canonical: "https://www.pixreveal.com/",
      },
    },
    {
      path: "/editor",
      name: "editor",
      component: () => import("@/views/EditorView.vue"),
      meta: {
        robots: "index, follow",
        title: "Pixel Art Editor & Drawing Tool | PixReveal",
        description:
          "Create custom pixel art directly in your browser and submit your drawings to be featured in official PixReveal game modes!",
        canonical: "https://www.pixreveal.com/editor",
      },
    },
    {
      path: "/privacy",
      name: "privacy",
      component: () => import("@/views/PrivacyView.vue"),
      meta: {
        robots: "index, follow",
        title: "Privacy Policy | PixReveal",
        description:
          "Privacy information for PixReveal, including YouTube OAuth and Stream Mode chat processing.",
        canonical: "https://www.pixreveal.com/privacy",
      },
    },
    {
      path: "/singleplayer",
      name: "singleplayer",
      component: () => import("@/views/SinglePlayerView.vue"),
      meta: {
        robots: "index, follow",
        title:
          "Free Singleplayer Pixel Image Guessing Game | PixReveal",
        description:
          "Play free browser pixel art guessing games: Classic, Gravity, Inspect & Cell Split. Test your visual recognition and beat your best score!",
        canonical: "https://www.pixreveal.com/singleplayer",
      },
    },
    {
      path: "/classic",
      name: "classic",
      component: () => import("@/views/GameView.vue"),
      meta: { robots: "noindex" },
    },
    {
      path: "/stream",
      name: "stream",
      component: () => import("@/views/StreamPlatformView.vue"),
      meta: {
        robots: "index, follow",
        title: "Interactive Stream Games for Twitch & YouTube | PixReveal",
        description:
          "Let your Twitch or YouTube Live viewers play PixReveal directly through stream chat with interactive pixel-guessing games. Free and easy to set up.",
        canonical: "https://www.pixreveal.com/stream",
      },
    },
    {
      path: "/stream/youtube",
      name: "stream-youtube",
      component: () => import("@/components/streaming/StreamingMode.vue"),
      meta: { robots: "noindex", chatPlatform: "youtube" },
    },
    {
      path: "/stream/twitch",
      name: "stream-twitch",
      component: () => import("@/components/streaming/StreamingMode.vue"),
      meta: { robots: "noindex", chatPlatform: "twitch" },
    },
    {
      path: "/online",
      name: "online",
      component: () => import("@/views/GameView.vue"),
      meta: { robots: "noindex" },
    },
    {
      path: "/cell-split",
      name: "cell-split",
      component: () => import("@/views/CellSplitView.vue"),
      meta: { robots: "noindex" },
    },
    // Survival wurde durch Cell Split ersetzt
    { path: "/survival", redirect: "/singleplayer" },
    {
      path: "/inspect",
      name: "inspect",
      component: () => import("@/views/InspectView.vue"),
      meta: { robots: "noindex" },
    },
    {
      path: "/gravity",
      name: "gravity",
      component: () => import("@/views/GravityView.vue"),
      meta: { robots: "noindex" },
    },
    {
      path: "/daily",
      name: "daily",
      component: () => import("@/views/DailyView.vue"),
      meta: { robots: "noindex" },
    },
    {
      path: "/rankings-daily",
      name: "rankings-daily",
      component: () => import("@/views/DailyRankingsView.vue"),
      meta: { robots: "noindex" },
    },
    {
      path: "/rankings-yesterday",
      name: "rankings-yesterday",
      component: () => import("@/views/YesterdayRankingsView.vue"),
      meta: { robots: "noindex" },
    },
    {
      path: "/gameover-daily",
      name: "gameover-daily",
      component: GameOverDailyView,
      meta: { robots: "noindex" },
    },
    {
      path: "/gameover",
      name: "gameover",
      component: GameOverView,
      meta: { robots: "noindex" },
    },
    {
      path: "/gameover-online",
      name: "gameover-online",
      component: GameOverOnlineView,
      meta: { robots: "noindex" },
    },
    {
      path: "/gameover-party-host",
      name: "gameover-party-host",
      component: GameOverPartyHostView,
      meta: { robots: "noindex" },
    },
    {
      path: "/gameover-party-player",
      name: "gameover-party-player",
      component: GameOverPartyPlayerView,
      meta: { robots: "noindex" },
    },
    {
      path: "/lobby",
      name: "lobby",
      component: () => import("@/views/LobbyView.vue"),
      meta: { robots: "noindex" },
    },
    {
      path: "/party-lobby",
      name: "party-lobby",
      component: () => import("@/views/LobbyView.vue"),
      meta: { robots: "noindex", mode: "party" },
    },
    {
      path: "/party-host",
      name: "party-host",
      component: () => import("@/views/PartyHostView.vue"),
      meta: { robots: "noindex" },
    },
    {
      path: "/party-player",
      name: "party-player",
      component: () => import("@/views/PartyPlayerView.vue"),
      meta: { robots: "noindex" },
    },
    {
      path: "/play-party",
      name: "play-party",
      component: () => import("@/views/CreatePartyView.vue"),
      meta: {
        robots: "index, follow",
        title: "Play Local Party Game – Use Phones as Controllers | PixReveal",
        description:
          "Host a local party game on your TV or screen. Players join instantly with their smartphones. No app download required!",
        canonical: "https://www.pixreveal.com/play-party",
      },
    },
    {
      path: "/play-party/join",
      name: "play-party-join",
      component: () => import("@/views/JoinPartyView.vue"),
      meta: {
        robots: "noindex",
        title: "Join a Party Game | PixReveal",
      },
    },
    {
      path: "/play-online",
      name: "play-online",
      component: () => import("@/views/CreateOnlineView.vue"),
      meta: {
        robots: "index, follow",
        title: "Online Pixel Art Multiplayer Game | PixReveal",
        description:
          "Play a free online pixel art multiplayer game. Host or join private lobbies, compete with friends worldwide, and guess pixel art in real time from any device.",
        canonical: "https://www.pixreveal.com/play-online",
      },
    },
    {
      path: "/play-online/join",
      name: "play-online-join",
      component: () => import("@/views/JoinOnlineView.vue"),
      meta: {
        robots: "noindex",
        title: "Join an Online Game | PixReveal",
      },
    },
    {
      path: "/free-jackbox-alternative",
      name: "free-jackbox-alternative",
      component: () => import("@/views/FreeJackboxAlternativeView.vue"),
      meta: seoLandingRoutes["/free-jackbox-alternative"].meta,
    },
    {
      path: "/free-kahoot-alternative",
      name: "free-kahoot-alternative",
      component: () => import("@/views/FreeKahootAlternativeView.vue"),
      meta: seoLandingRoutes["/free-kahoot-alternative"].meta,
    },
    {
      path: "/free-skribbl-and-gartic-alternative",
      name: "free-skribbl-and-gartic-alternative",
      component: () => import("@/views/FreeGarticAlternativeView.vue"),
      meta: seoLandingRoutes["/free-skribbl-and-gartic-alternative"].meta,
    },
    {
      path: "/free-pixel-guessr-alternative",
      name: "free-pixel-guessr-alternative",
      component: () => import("@/views/FreePixelGuessrView.vue"),
      meta: seoLandingRoutes["/free-pixel-guessr-alternative"].meta,
    },
    {
      path: "/picture-reveal-game",
      name: "picture-reveal-game",
      component: () => import("@/views/OnlineRevealGameView.vue"),
      meta: seoLandingRoutes["/picture-reveal-game"].meta,
    },
    {
      path: "/phone-controller-party-game",
      name: "phone-controller-party-game",
      component: () => import("@/views/PhoneControllerPartyGameView.vue"),
      meta: seoLandingRoutes["/phone-controller-party-game"].meta,
    },
    {
      path: "/friday-afterwork-game",
      name: "friday-afterwork-game",
      component: () => import("@/views/FridayGameView.vue"),
      meta: seoLandingRoutes["/friday-afterwork-game"].meta,
    },
    {
      path: "/about",
      name: "about",
      component: () => import("@/views/AboutView.vue"),
      meta: {
        robots: "index, follow",
        title: "About PixReveal – The Pixel Art Guessing Game",
        description:
          "Learn more about PixReveal, the free pixel art guessing game, its development, roadmap, and upcoming features.",
        canonical: "https://www.pixreveal.com/about",
      },
    },
    {
      path: "/faq",
      name: "faq",
      component: () => import("@/views/FAQView.vue"),
      meta: {
        robots: "index, follow",
        title: "PixReveal FAQ – Frequently Asked Questions",
        description: "Find answers to common questions about PixReveal, including gameplay, multiplayer, scoring, accounts, and how to play.",
        canonical: "https://www.pixreveal.com/faq",
      },
    },
    {
      path: "/blog",
      name: "blog",
      component: () => import("@/views/BlogView.vue"),
      meta: blogRoute.meta,
    },
    {
      path: "/user-gallery",
      name: "gallery",
      component: () => import("@/views/GalleryView.vue"),
      meta: { robots: "noindex" },
    },
    {
      path: "/hall-of-fame",
      name: "hall-of-fame",
      component: () => import("@/views/HallOfFameView.vue"),
      meta: {
        robots: "index, follow",
        title: "Hall of Fame – Daily Challenge Winners | PixReveal",
        description:
          "Check out the PixReveal Daily Champions! See who guessed the drawings with the highest score and learn how to secure your own place in the Hall of Fame.",
        canonical: "https://www.pixreveal.com/hall-of-fame",
      },
    },
    {
      path: "/partners",
      name: "partners",
      component: () => import("@/views/PartnersView.vue"),
      meta: {
        robots: "index, follow",
        title: "Gaming Partners & Communities | PixReveal",
        description:
          "Discover featured gaming communities and partners like GameBuddies.io. Connect with players, find teammates, and level up your multiplayer experience.",
        canonical: "https://www.pixreveal.com/partners",
      },
    },
    {
      path: "/country-rankings",
      name: "country-rankings",
      component: () => import("@/views/CountryRankingsView.vue"),
      meta: {
        robots: "index, follow",
        title: "Country Rankings – Which Country Has the Most Stars? | PixReveal",
        description:
          "See which countries collect the most stars in PixReveal. Compare total and average stars and play a round to help your country climb.",
        canonical: "https://www.pixreveal.com/country-rankings",
      },
    },
    // Path Guard: always put at the bottom!
    {
      path: "/:pathMatch(.*)*",
      component: () => import("@/views/NotFoundView.vue"),
      meta: { robots: "noindex" },
    },
  ],
});

router.beforeEach((to, from) => {
  const gameStore = useGameStore();
  const channelStore = useChannelStore();
  const partyStore = usePartyStore();
  const onlineStore = useOnlineStore();

  // Alte Links mit ?role=join|host auf die neuen Seiten umleiten.
  const legacyJoinPaths: Record<string, string> = {
    "/play-party": "/play-party/join",
    "/play-online": "/play-online/join",
  };
  if (legacyJoinPaths[to.path] && typeof to.query.role === "string") {
    const { role, ...query } = to.query;
    return {
      path: role === "join" ? legacyJoinPaths[to.path] : to.path,
      query,
    };
  }

  if (to.path === "/" && typeof to.query?.id === "string") {
    const inviteMode = String(to.query?.mode || "");
    const joinSuffix = String(to.query?.role || "join") === "host" ? "" : "/join";
    if (inviteMode === "party") {
      return { path: `/play-party${joinSuffix}`, query: { id: to.query.id } };
    }
    if (inviteMode === "online") {
      return { path: `/play-online${joinSuffix}`, query: { id: to.query.id } };
    }
  }

  const validPathsForGameOver = [
    "/classic",
    "/online",
    "/cell-split",
    "/inspect",
    "/gravity",
    "/party-host",
    "/party-player",
  ];

  const needRounds = [
    "/classic",
    "/cell-split",
    "/online",
    "/inspect",
    "/gravity",
    "/party-host",
    "/daily",
  ];

  if (
    needRounds.includes(to.path) &&
    (!gameStore.rounds || gameStore.rounds.length <= 0 || gameStore.currentRoundIndex > 1)
  ) {
    return "/";
  }

  if (to.path === "/daily" && useDailyStore().hasPlayedToday) {
    return "/";
  }

  if (to.path === "/gameover-daily" && from.path !== "/daily") {
    return "/";
  }

  const onlineGamePaths = ["/online", "/gravity", "/inspect"];

  if (
    to.path === "/gameover-online" &&
    (!onlineGamePaths.includes(from.path) ||
      channelStore.mode !== "regular" ||
      !channelStore.onlineGameRunning)
  ) {
    return "/";
  }

  if (
    (to.path === "/gameover" ||
      to.path === "/gameover-online" ||
      to.path === "/gameover-party-player" ||
      to.path === "/gameover-party-host") &&
    !validPathsForGameOver.includes(from.path)
  ) {
    return "/";
  }

  if (
    (from.path === "/gameover" ||
      from.path === "/gameover-online" ||
      from.path === "/gameover-daily" ||
      from.path === "/gameover-party-player" ||
      from.path === "/gameover-party-host") &&
    (validPathsForGameOver.includes(to.path) || to.path === "/daily")
  ) {
    const isSingleplayerReplayNavigation =
      from.path === "/gameover" &&
      ["/classic", "/gravity", "/inspect", "/cell-split"].includes(to.path) &&
      gameStore.gameState === "starting" &&
      !gameStore.isGameOver &&
      gameStore.currentRoundIndex === 0;

    if (isSingleplayerReplayNavigation) return true;

    const isPartyReplayNavigation =
      (from.path === "/gameover-party-host" || from.path === "/gameover-party-player") &&
      (to.path === "/party-player" || to.path === "/party-host") &&
      channelStore.mode === "party" &&
      channelStore.onlineGameRunning &&
      partyStore.consumeReplayNavigationWindow?.();

    if (isPartyReplayNavigation) return true;

    const isOnlineReplayNavigation =
      from.path === "/gameover-online" &&
      to.path === getOnlineGamePath(onlineStore.gameMode) &&
      channelStore.mode === "regular" &&
      channelStore.onlineGameRunning &&
      onlineStore.consumeReplayNavigationWindow?.();

    if (isOnlineReplayNavigation) return true;
    return "/";
  }

  return true;
});

router.onError((err) => {
  const message = String(err?.message || "");
  const name = String(err?.name || "");
  const isChunkLoadError =
    name === "ChunkLoadError" ||
    /Loading chunk \d+ failed/i.test(message) ||
    /failed to fetch dynamically imported module/i.test(message) ||
    /importing a module script failed/i.test(message);

  if (!isChunkLoadError) return;

  try {
    const key = "pixreveal_router_chunk_reload_v1";
    if (sessionStorage.getItem(key) === "1") return;
    sessionStorage.setItem(key, "1");
    window.location.reload();
  } catch {
    window.location.reload();
  }
});

router.afterEach((to) => {
  if (to.meta.title) {
    document.title = String(to.meta.title);
  }

  let metaDescription = document.querySelector('meta[name="description"]');
  if (to.meta.description) {
    if (!metaDescription) {
      metaDescription = document.createElement("meta");
      metaDescription.setAttribute("name", "description");
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute("content", String(to.meta.description));
  } else if (metaDescription) {
    metaDescription.remove();
  }

  let metaRobots = document.querySelector('meta[name="robots"]');
  if (to.meta.robots) {
    if (!metaRobots) {
      metaRobots = document.createElement("meta");
      metaRobots.setAttribute("name", "robots");
      document.head.appendChild(metaRobots);
    }
    metaRobots.setAttribute("content", String(to.meta.robots));
  } else if (metaRobots) {
    metaRobots.setAttribute("content", "index, follow");
  }

  let canonicalLink = document.querySelector('link[rel="canonical"]');
  if (to.meta.canonical) {
    if (!canonicalLink) {
      canonicalLink = document.createElement("link");
      canonicalLink.setAttribute("rel", "canonical");
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute("href", String(to.meta.canonical));
  } else if (canonicalLink) {
    canonicalLink.remove();
  }

  const socialValues = {
    title: String(to.meta.title ?? "PixReveal – Free Pixel Art Guessing Game"),
    description: String(to.meta.description ?? "Guess pixel art in your browser, solo or with friends."),
    url: String(to.meta.canonical ?? "https://www.pixreveal.com/"),
  };
  for (const prefix of ["og", "twitter"]) {
    for (const [key, value] of Object.entries(socialValues)) {
      const property = `${prefix}:${key}`;
      let tag = document.querySelector(`meta[property="${property}"]`);
      if (!tag) {
        tag = document.createElement("meta");
        tag.setAttribute("property", property);
        document.head.appendChild(tag);
      }
      tag.setAttribute("content", value);
    }
  }
});

export default router