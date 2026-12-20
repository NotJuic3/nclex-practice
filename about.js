// About page text. Owen writes this in his own words; Claude only made the headings.
// Edit the text between the backticks. Leave a blank line between paragraphs.
// The "About" link on the home screen stays hidden until at least one section has text.
// Plain text only: < and > are shown as typed, and links are not clickable.
//
// A section can also have a step diagram, drawn as boxes in one column (works on phones, light and dark):
//   flowTitle: a short bold line above the boxes (optional)
//   flow: [{who: "AI", title: "Draft", text: "one short sentence"}, ...]
//         who is the small tag on the box. Use "Owen" for steps you do yourself; those boxes turn gold.
//   flowNote: one line in a dashed box under the diagram (optional)
//   after: more paragraphs under the diagram (optional, same rules as text)
// DRAFT marks below = Claude wrote it for Owen to rewrite. Delete the mark once it's in your words.
window.NCLEX_ABOUT = [
  {heading: "Who I am", text: `Hello! I'm Owen Jones and I'm the creator of this app. I'm a fourth year nursing student at the University of Cincinnati. I hope to start working in pediatrics after I graduate. Currently I work as an EMT on a Mobile ICU. I'm passionate about medicine and love learning and teaching others. And that's part of the reason I started this project.`},
  {heading: "Why I built this", text: `Before I found my passion for medicine, I firmly believed I was going to be a software engineer. This caused me to have a unique perspective (from both a tech and a medical point of view) on AI as it became such a dynamic and pivotal phenomenon in our society. And while that can be scary, I found myself more fascinated than afraid. I want to be able to use and teach people how to use this tool to help people rather than shun it. I wanted to not only further my knowledge of how to work with AI safely, efficiently, and effectively, but I also wanted to share with my peers what an amazing tool it could be when used properly. I think AI can transform medicine beyond education, and I made this app to teach people in just a small way what it can help create (like this app!).`},
  {heading: "What makes this different", text: `It's free, and it always will be. There's no paid version and no sign-up.

It's made by a student, for students. I'm studying for the same NCLEX you are. The weekly class challenge means we can study together, and compete a little.

It fits in the gaps. It works on your phone with no login, so you can answer a few questions on a break at clinicals, taking the bus, or before bed.

You can check every answer against verified sources. After you answer, tap "Sources" to see where each fact came from: free OpenStax nursing textbooks, FDA drug labels, and the official NCLEX test plan. You don't have to take my word for it.

And I'm open about how it's made, specifically my role vs AI's. The next two sections show exactly how, including the mistakes we caught and fixed.`},

  // Claude updated this section (2026-12-20) to match how questions are made now, and added the diagram. Owen to approve or reword.
  {heading: "How the questions get made", text: `Every question starts with AI, but none go live without passing a series of checks first. Every fact in a question has to be cited back to a free, open source, and every draft is graded against a 12-point checklist I wrote. It checks that there is one clearly best answer, that every wrong answer is a mistake a real student might make, that the right answer is something an RN can actually do, and that the wording is original rather than copied from a textbook.`,
    flowTitle: "How a new question is made",
    flow: [
      {who: "Sources", title: "Free, open sources", text: "OpenStax nursing textbooks, FDA drug labels, and the NCSBN's 2026 NCLEX test plan."},
      {who: "AI", title: "Fact notes", text: "An agent pulls short facts from the sources, each one cited."},
      {who: "AI", title: "Draft", text: "A drafting agent, set up with my instructions and rubric, writes from those notes only. It never sees the textbook itself, which makes copying much less likely."},
      {who: "Script", title: "Copy check", text: "A script flags wording that is too close to the textbook."},
      {who: "AI x2", title: "Two separate reviewers", text: "Each one grades the draft against my checklist without seeing the other's grades. Drafts that fail get rewritten and checked again."},
      {who: "Owen", title: "My blind check", text: "I answer a random sample myself before I look at the reviewers' verdict, so I'm not just agreeing with them. Anything they're unsure about comes to me too."},
      {who: "Owen", title: "I approve it", text: "Automatic checks run on every change, and I read and merge each one myself before it goes live."},
    ],
    flowNote: "You keep it honest: tap \"Report this question\" and it comes back to me to fix or pull.",
    after: `How do I know the reviewers work? I tested them with drafts I had planted errors in. The question reviewer caught all 12, and the reviewers for the first case study caught all 9.

The questions live today were made a little differently. They were drafted with the textbook open, then reviewed. In December 2026, two reviewers re-checked every one of the 184 live questions, looking for wording too close to the book. They found 296 sentences in 121 questions that needed rewording. Each one was rewritten and then checked by a third reviewer. Problems like that are why the new way, shown above, keeps the drafting agent away from the textbook. The case studies were the first work made that way, and every new question will be too.

Case studies get even more of my time. I write the patient's story, and I approve the chart (vitals, labs, orders) before any question is written. After the reviewers finish, I take the whole case blind, like you would.`},

  // DRAFT (Claude, 2026-12-20). Owen to approve or reword.
  {heading: "Found a mistake?", text: `I make mistakes all the time, and I try to be transparent about all of them! So, questions can still be wrong. If one looks off, tap "Report this question." It goes to a short anonymous form, and I read every report.

If you're right, I fix the question or pull it from the bank. A fix goes through the same checks as a new question, so a correction doesn't sneak in a new mistake.

If you leave answer sharing on, your anonymous answers also show me which questions are too easy, too hard, or might have the wrong answer key. You can turn it off any time. (But it helps me a ton if you don't.)`},

  // DRAFT (Claude, 2026-12-20). Owen to rewrite: these are his habits and his lesson.
  {heading: "How to use AI well (what I learned)", text: `A lot of people worry that AI makes students lazy or teaches wrong information. Both can happen. Here are the habits that made this project work, and they work for studying too.

Answer first, then ask. Pick your answer before you ask AI why. If it thinks for you, you don't learn it.

Ask where it got that. AI sounds just as sure when it's wrong. A source you can open turns "trust me" into something you can check.

Test it before you trust it. I gave the reviewers questions with planted mistakes to see what they would miss. Try the same with any AI tool: ask it about something you already know cold.

Use two checks for anything that matters. One reviewer missed things a second one caught. It's the same idea as an independent double check on a high-alert med.

Stay the one who signs off. AI drafted the questions and wrote most of the code, but every decision and every change went through me. It's a tool you supervise, not a source you trust blindly.`},

  {heading: "How I built the app", text: `I built this while taking Anthropic's AI Fluency course, and the app is my hands-on project for it. I used Claude Code to write most of the code. My job was deciding what to build and how it should work: how select-all questions are scored, how the mock exam is timed, what data is collected and how you can turn it off. Then I reviewed every change before it went live.

I learned GitHub along the way. Every change comes in as a pull request that I read and merge myself, and automatic checks run on each one to catch broken questions or scoring mistakes before they reach you. The site is free on GitHub Pages, and the weekly challenge and anonymous answer data run on Supabase.

The whole thing is free and will stay free. The code is open source, and the questions are shared under the same Creative Commons license as the textbooks they come from.`},
];
