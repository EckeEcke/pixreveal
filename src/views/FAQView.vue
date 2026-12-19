<template>
  <main class="page">
    <ContentPage>
      <header class="page-header">
        <p class="eyebrow">QUESTIONS &amp; ANSWERS</p>
        <h1 class="heading">PixReveal <span>FAQ</span></h1>
        <p class="subheadline">
          Everything you need to know about modes, multiplayer, moderation, and local saves.
        </p>
      </header>
      <FAQComponent :items="generalFaqs" two-columns />
    </ContentPage>
  </main>
</template>

<script setup lang="ts">
import ContentPage from "@/components/page-layout/ContentPage.vue"
import FAQComponent from "@/components/page-ui/FAQComponent.vue"

const generalFaqs = [
  {
    question: "What is PixReveal and how do you play?",
    answer:
      "PixReveal is a drawing quiz game where images reveal themselves pixel by pixel. Your goal is to recognize the drawing and guess the correct answer before the timer runs out. The faster you submit the correct answer, the more points you get.",
  },
  {
    question: "What game modes are available?",
    answer:
      "You can play in Classic mode, where pixels pop up randomly across the canvas, or in Gravity mode, where pixels drop down from the top in a Tetris-style animation. In Inspect mode the canvas is completely dark. Only through a lens you can inspect parts of the whole image. Move the lens to find out what it is.",
  },
  {
    question: "Can I play solo or with friends?",
    answer:
      "You can play solo in singleplayer mode to chase high scores, or play with friends. There is no random matchmaking with strangers. For multiplayer, you can either host a local party game Jackbox-style where one screen acts as the host and everyone uses their smartphones as controllers, or invite friends to a private online lobby where everyone plays on their own screen.",
  },
  {
    question: "How many players can play multiplayer?",
    answer:
      "Party Mode and Online Multiplayer both support up to 10 players.",
  },
  {
    question: "Is PixReveal safe for work?",
    answer:
      "Yes, PixReveal is safe for work. It is designed as a game for everyone. All drawings including user generated content are curated to provide a great experience for everybody.",
  },
  {
    question: "I am not into anime or gaming. Can I still play the game?",
    answer:
      "Yes, PixReveal is customizable. Just choose General as drawing mix. General includes Objects & People, Nature and Food. Nerdy mix contains Movies & TV, Anime & Cartoons and Gaming. Mixed includes all drawings.",
  },
  {
    question: "Can I play PixReveal via keyboard?",
    answer:
      "Yes, the game is playable via keyboard! You can use 1, 2, 3 and 4 to select the according answers. By selecting the small ⌨️ keyboard icon on the top right of the game screen, you can also display small key hints on the answer buttons.",
  },
  {
    question: "Some players use avatars and text animations that are not available. Where can I get these?",
    answer:
      "By completing achievements in PixReveal, you can unlock special avatars and text animations. You can view your unlocked achievements in your profile.",
  },
  {
    question: "I submitted art, but I don't see it in the game?",
    answer:
      "Submitted artwork goes through a manual approval process for moderation. Additionally, user-generated content (UGC) must be enabled in the settings. Once your art is approved, it can be viewed and admired in the user gallery.",
  },
  {
    question: "Where can I report bugs?",
    answer:
      "If you encounter any bugs or issues, you can report them via GitHub or Discord. Both platforms are linked directly on the about page.",
  },
  {
    question: "Is there a registration or account system?",
    answer:
      "No, a registration system does not exist. You can host rooms, play solo, join games, and submit your final scores to the global leaderboard instantly without ever needing an account. Achievements and unlockables are saved exclusively in your browser.",
  },
]
</script>

<style scoped>
.page {
  width: 100%;
  box-sizing: border-box;
}

.page-header {
  min-width: 0;
  margin-bottom: 28px;
}

.eyebrow {
  margin: 0 0 6px;
  color: var(--primary);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.12em;
  line-height: 1.5;
  text-transform: uppercase;
}

.heading {
  margin: 0;
  color: #fff;
  font-family: var(--font-display), sans-serif;
  font-size: clamp(30px, 4vw, 46px);
  font-weight: 900;
  line-height: 1.12;
  letter-spacing: -0.035em;
  text-align: left;
  text-transform: none;
  text-shadow: none;
}

.heading > span {
  color: var(--primary);
}

.subheadline {
  max-width: 48ch;
  margin: 14px 0 0;
  color: rgba(255, 255, 255, 0.72);
  font-size: 15px;
  line-height: 1.6;
}
</style>