<template>
  <ContentPage>
    <main class="stream-platform-content">
      <header class="stream-hero">
        <p class="eyebrow">TWITCH &amp; YOUTUBE LIVE</p>
        <h1>Play together with your chat</h1>
        <p class="intro">
          Are you a streamer on Twitch or YouTube? Stream PixReveal live and let
          your viewers play via your chat.
        </p>
      </header>

      <section class="platform-section" aria-labelledby="platform-heading">
        <h2 id="platform-heading">Choose your streaming platform</h2>
        <div class="platform-grid">
          <router-link to="/stream/twitch" class="tile-link" data-sfx="click">
            <SelectionTile
              icon-name="pixel:twitch"
              size="lg"
              btn-text="TWITCH"
              sub-title="Play through your Twitch chat"
              btn-color="var(--neon-social)"
              :feature-badges="['Twitch chat', 'No login required']"
            />
          </router-link>

          <router-link to="/stream/youtube" class="tile-link" data-sfx="click">
            <SelectionTile
              icon-name="pixel:youtube"
              size="lg"
              btn-text="YOUTUBE"
              sub-title="Play through your YouTube live chat"
              btn-color="var(--neon-error)"
              :feature-badges="['YouTube Live', 'OAuth login']"
            />
          </router-link>
        </div>
      </section>

      <section class="stream-video section-divider" aria-labelledby="video-heading">
        <h2 id="video-heading">See Stream Mode in action</h2>
        <YoutubeEmbed
          class="stream-platform-video"
          video-id="9Np-F4NZ_RI"
        />
      </section>

      <div class="two-columns section-divider">
        <section class="seo-section">
          <h2>Interactive Stream Games for Twitch & YouTube Live</h2>
          <p class="party-desc">
            PixReveal Stream Mode lets content creators host interactive pixel-guessing games directly with their live audience. Viewers don't need to join external lobbies or scan QR codes—they simply type their guesses straight into your stream chat.
          </p>
          <p class="party-desc">
            The automated bot tracks chat messages in real time, registers the fastest correct guesses, and updates the live stream leaderboard instantly. Whether you broadcast on Twitch or YouTube Live, setting up takes less than 60 seconds.
          </p>
        </section>

        <section class="seo-section">
          <h2>How Stream Mode Works</h2>
          <ol class="step-list">
            <li>Select your streaming platform (Twitch or YouTube Live).</li>
            <li>Connect your channel or enter your stream details.</li>
            <li>Capture the host screen using OBS, Streamlabs, or Prism.</li>
            <li>Your viewers type 1, 2, 3, 4 or the full word directly in live chat.</li>
          </ol>
        </section>
      </div>

      <FAQComponent :items="streamFaqs" class="stream-faq section-divider" />
    </main>
  </ContentPage>
</template>

<script setup lang="ts">
import ContentPage from "@/components/page-layout/ContentPage.vue";
import SelectionTile from "@/components/page-ui/SelectionTile.vue";
import YoutubeEmbed from "@/components/page-ui/YoutubeEmbed.vue";
import FAQComponent from "@/components/page-ui/FAQComponent.vue";

const streamFaqs = [
  {
    question: "Do my viewers need to open a separate browser tab to play?",
    answer:
      "No! That is the best part of Stream Mode. Viewers stay on Twitch or YouTube and participate entirely by typing numbers or answer words into your live stream chat.",
  },
  {
    question: "How does latency/stream delay affect gameplay?",
    answer:
      "PixReveal is built specifically with stream delay in mind. Reveal speeds and timer limits can be adjusted to give both low-latency and standard-delay viewers a fair chance to guess.",
  },
  {
    question: "Is Stream Mode free for content creators?",
    answer:
      "Yes, PixReveal Stream Mode is 100% free for streamers and requires no premium subscription or software installations.",
  },
];
</script>

<style scoped>
.stream-platform-content {
  color: var(--text-main);
}

.stream-hero {
  max-width: 760px;
  margin-bottom: 32px;
}

.eyebrow {
  margin: 0 0 6px;
  color: var(--primary);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.12em;
  line-height: 1.5;
}

.stream-hero h1 {
  margin: 0;
  color: #fff;
  font-family: var(--font-display), sans-serif;
  font-size: clamp(30px, 4vw, 46px);
  font-weight: 900;
  line-height: 1.12;
  letter-spacing: -0.035em;
  text-align: left;
  text-shadow: none;
}

.intro {
  max-width: 60ch;
  margin: 16px 0 0;
  color: rgba(255, 255, 255, 0.76);
  font-size: 16px;
  line-height: 1.6;
}

.platform-section {
  padding-top: 28px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.platform-section h2,
.stream-video h2,
.seo-section h2 {
  margin: 0 0 20px;
  color: #fff;
  font-size: clamp(22px, 2.5vw, 28px);
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: -0.02em;
  text-shadow: none;
}

.platform-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin: 32px auto 0;
  text-align: left;
}

.stream-platform-video {
  margin: 0 auto;
  aspect-ratio: 16 / 7.7;
}

.section-divider {
  margin-top: 48px;
  padding-top: 36px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.stream-video {
  display: grid;
  gap: 20px;
}

.tile-link {
  display: block;
  color: inherit;
  text-decoration: none;
  width: 100%;
}

.tile-link button {
  width: 100%;
}

.two-columns {
  display: grid;
  grid-template-columns: 1fr;
  gap: 32px;
  text-align: left;
}

@media (min-width: 1024px) {
  .two-columns {
    grid-template-columns: 1fr 1fr;
  }
}

.party-desc {
  margin: 12px 0;
  line-height: 1.6;
  font-size: 0.95rem;
  color: rgba(255, 255, 255, 0.85);
}

.step-list {
  margin: 12px 0;
  padding-left: 20px;
  line-height: 1.8;
  color: rgba(255, 255, 255, 0.85);
}

.step-list li {
  margin-bottom: 8px;
}

.stream-faq {
  text-align: left;
}

@media (max-width: 640px) {
  .platform-grid {
    grid-template-columns: 1fr;
  }
}
</style>