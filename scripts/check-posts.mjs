// Checks every blog post and lists what is scheduled. Run: npm run check
import { loadPosts, validatePost, earlyLinks, isPublished, toDateStr, todayStr, site } from "./lib/posts.mjs";

let failed = 0;
const scheduled = [];
let live = 0;
const posts = loadPosts();
for (const post of posts) {
  const { errors, warnings } = post.parseError ? { errors: [post.parseError], warnings: [] } : validatePost(post);
  if (!post.parseError && !post.data.draft) errors.push(...earlyLinks(post, posts));
  if (errors.length) failed += 1;
  errors.forEach((m) => console.error(`ERROR   src/posts/${post.file}: ${m}`));
  warnings.forEach((m) => console.log(`note    src/posts/${post.file}: ${m}`));
  if (errors.length) continue;
  if (isPublished(post.data)) live += 1;
  else scheduled.push(`${post.data.draft ? "draft     " : toDateStr(post.data.date)}  ${post.data.title}`);
}
console.log(`\n${live} published, ${scheduled.length} waiting (today is ${todayStr()} in ${site.publishTimeZone}).`);
scheduled.sort().forEach((s) => console.log(`  ${s}`));
if (failed) {
  console.error(`\n${failed} post(s) need fixing. The live site stays as it is until this passes.`);
  process.exit(1);
}
