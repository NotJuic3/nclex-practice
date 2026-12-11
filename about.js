// About page text. Owen writes this in his own words; Claude only made the headings.
// Edit the text between the backticks. Leave a blank line between paragraphs.
// The "About" link on the home screen stays hidden until at least one section has text.
// Plain text only: < and > are shown as typed, and links are not clickable.
window.NCLEX_ABOUT = [
  {heading: "Who I am", text: `Hello! I'm Owen Jones and I'm the creator of this app. I'm a fourth year nursing student at the University of Cincinnati. I hope to start working in pediatrics after I graduate. Currently I work as an EMT on a Mobile ICU. I'm passionate about medicine and love learning and teaching others. And that's part of the reason I started this project.`},
  {heading: "Why I built this", text: `Before I found my passion for medicine, I firmly believed I was going to be a software engineer. This caused me to have a unique perspective (from both a tech and a medical point of view) on AI as it became such a dynamic and pivotal phenomenon in our society. And while that can be scary, I found myself more fascinated than afraid. I want to be able to use and teach people how to use this tool to help people rather than shun it. I wanted to not only further my knowledge of how to work with AI safely, efficiently, and effectively, but I also wanted to share with my peers what an amazing tool it could be when used properly. I think AI can transform medicine beyond education, and I made this app to teach people in just a small way what it can help create (like this app!).`},
  {heading: "How the questions get made", text: `Every question starts with AI, but none go live without passing a lot of checks first. A drafting agent (Claude, set up with my written instructions and grading rubric) writes each question from free, open sources: the OpenStax nursing textbooks, FDA drug labels, and the NCSBN's 2026 NCLEX test plan. Every fact in a question has to be cited back to one of those sources.

Each draft is then graded against a 12-point checklist I wrote. It checks that there is one clearly best answer, that every wrong answer is a mistake a real student might make, that the right answer is something an RN can actually do, and that the wording is original rather than copied from a textbook. A separate review agent does the grading without seeing the drafter's notes. Before I trusted it, I tested it with questions I had planted errors in, and it caught all 12. Questions that fail get rewritten and checked again.

Then I review a random sample myself, and I make my call before I look at the agent's verdict, so I'm not just agreeing with it. Anything the agent is unsure about comes to me too.

Questions can still be wrong. If one looks off, tap "Report this question." If you leave answer sharing on, your anonymous answers also show me which questions are too easy, too hard, or might have the wrong answer key.`},
  {heading: "How I built the app", text: `I built this while taking Anthropic's AI Fluency course, and the app is my hands-on project for it. I used Claude Code to write most of the code. My job was deciding what to build and how it should work: how select-all questions are scored, how the mock exam is timed, what data is collected and how you can turn it off. Then I reviewed every change before it went live.

I learned GitHub along the way. Every change comes in as a pull request that I read and merge myself, and automatic checks run on each one to catch broken questions or scoring mistakes before they reach you. The site is free on GitHub Pages, and the weekly challenge and anonymous answer data run on Supabase.

The whole thing is free and will stay free. The code is open source, and the questions are shared under the same Creative Commons license as the textbooks they come from.`},
];
