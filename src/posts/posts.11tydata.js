export default {
  layout: "layouts/post.njk",
  permalink: (data) => `/blog/${data.page.fileSlug}/`,
  eleventyComputed: {
    // "convert" in a post's settings puts a live converter at the top, "countdown" the days until an event. See .claude/skills/new-post.
    script: (data) => (data.countdown ? "until" : Array.isArray(data.convert) ? "pair" : data.convert === "minutes" ? "decimal" : "")
  }
};
