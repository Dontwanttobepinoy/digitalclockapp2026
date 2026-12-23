export default {
  layout: "layouts/post.njk",
  script: "",
  permalink: (data) => `/blog/${data.page.fileSlug}/`
};
