# DevOps Dari · DevOps దారి 🛤️

A free learning app for adults preparing for **DevOps, cloud and Jira jobs**, in **English and Telugu**. "Dari" (దారి) means *path*.

**Open it:** https://karthikvepuriphoto-gif.github.io/devops-dari/ (works once the repository is public and GitHub Pages is on).

Every lesson, lab, quiz question, interview answer and button is in English and Telugu. Learners switch between **EN**, **తె** and **EN+తె** (both side by side) at the top. Telugu is written the way Telugu engineers speak: Telugu script, with tech words, commands and code kept in English.

## What's inside (iteration 1)

- **9 job paths**, step by step from beginner to senior: Complete beginner (first IT job), DevOps Engineer, Cloud Engineer (AWS/GCP), SRE / Monitoring, Build & Release, Kubernetes / Platform, Kafka Admin, Jira Administrator, Project Manager / Scrum Master.
- **18 topics**, each with lessons at three levels (beginner, intermediate, advanced), hands-on **labs** with exact commands and copy buttons, a **quiz** (multiple choice and "type the command"), **interview questions** with model answers, a **cheat sheet** and the **best free sources** (official docs, free courses, playgrounds and Telugu videos).
- **Jira by role:** filter everything by Team member / Developer, Manager / Scrum Master, or Jira Admin. Covers JQL, boards, sprints, reports, schemes, workflows, Automation rules, GitHub and Jenkins integration and the REST API.
- **Mock interview mode:** one question at a time; say the answer out loud, then compare. Mark "I knew it" or "Practise again".
- **Quiz mode:** pick topics, level and length. Wrong answers are saved so you can practise them again.
- **6 portfolio projects** that join the tools together (CI/CD to Kubernetes, Terraform + Ansible, monitoring stack, Kafka pipeline, Jira-driven delivery, portfolio site), each with steps, the labs that help, and how to talk about it in an interview.
- **Video library:** 75 free YouTube courses and talks picked per topic (20 in Telugu), playable inside the app, with a subtitle switch (Telugu / English / off). Listed in `data/videos.json`. Each video says whether it is in Telugu, shows how to get Telugu subtitles, and has our own key points in English and Telugu (`data/video-notes.json`, written from the video's chapters or description, never copied). Where the maker lists chapters, a tappable outline jumps the player to that part.
- **Pictures:** 36 simple diagrams we drew (2 per topic) on the Learn and Videos tabs (`data/diagrams/`).
- **Feedback form** link (Jotform) in the header, footer and at the end of lessons, labs, quizzes and interviews.
- **Search** across all lessons, questions, commands and videos, in both languages.
- **Progress** saved on the device, with backup and restore. Works offline after the first visit and can be added to the home screen.

| Topic | Lessons | Labs | Quiz | Interview | Cheat sheet | Free sources |
|---|---|---|---|---|---|---|
| 🧭 DevOps Basics | 15 | 6 | 25 | 22 | 18 | 11 (2 Telugu) |
| 🐧 Linux | 15 | 6 | 26 | 22 | 23 | 10 (1 Telugu) |
| 🌿 Git & GitHub | 13 | 6 | 23 | 23 | 22 | 10 (2 Telugu) |
| 🐍 Python for DevOps | 15 | 7 | 23 | 22 | 20 | 10 (2 Telugu) |
| ☁️ Cloud Fundamentals | 14 | 6 | 25 | 22 | 15 | 10 (1 Telugu) |
| 🟧 AWS | 13 | 5 | 21 | 21 | 19 | 12 (1 Telugu) |
| 🔷 Google Cloud (GCP) | 12 | 5 | 21 | 21 | 17 | 9 |
| 🐳 Docker | 14 | 6 | 26 | 25 | 18 | 11 (2 Telugu) |
| ☸️ Kubernetes | 17 | 6 | 27 | 25 | 20 | 14 (1 Telugu) |
| 🔧 Jenkins | 15 | 7 | 23 | 23 | 20 | 10 (2 Telugu) |
| 🟪 Terraform | 12 | 5 | 21 | 21 | 20 | 9 (1 Telugu) |
| 🅰️ Ansible | 11 | 5 | 23 | 22 | 19 | 12 (2 Telugu) |
| 🔥 Prometheus | 11 | 5 | 22 | 21 | 18 | 13 |
| 📊 Grafana | 11 | 5 | 22 | 21 | 16 | 13 |
| 🧵 Apache Kafka | 13 | 5 | 21 | 21 | 16 | 10 (2 Telugu) |
| 📦 Sonatype Nexus Repository | 10 | 5 | 19 | 18 | 13 | 9 (1 Telugu) |
| 🐸 JFrog Artifactory | 10 | 5 | 20 | 18 | 14 | 10 |
| 🗂️ Jira | 18 | 9 | 30 | 30 | 27 | 17 (2 Telugu) |
Totals: 239 lessons, 104 labs, 418 quiz questions, 398 interview questions, 335 cheat-sheet rows, 200 sources.

## Put it on a phone

Open the link in Chrome (Android) or Safari (iPhone/iPad) and choose **Add to Home screen**. It then opens like an app, even offline.

## Accuracy

- Content was researched against the official docs in December 2026 and written fresh in simple words. Where tools changed recently (AWS free plan, Kafka 4 without ZooKeeper, ingress-nginx retirement, Jira "work items" and "spaces", Grafana Alloy replacing Promtail, Jenkins Java 21+), the lessons say so.
- **No native Telugu speaker has reviewed the Telugu yet.**
- Some labs were run here (Docker labs, Python labs, Git labs, some Linux labs). Cloud, Kubernetes, Jenkins, Nexus, JFrog, Kafka, Prometheus/Grafana and Jira labs were written from the official docs but not run end to end.
- Cloud labs can cost money. Each one starts with a budget alert and ends with clean-up.

## Sources and credits

All text is original. Each topic's **Best free sources** tab links to the official docs, free courses, playgrounds and Telugu-language videos used to check facts and to learn more.

Ideas (never copied text) came from these openly licensed projects:

| Topic | Source | Licence | How it was used |
|---|---|---|---|
| Ansible | [geerlingguy/ansible-for-devops](https://github.com/geerlingguy/ansible-for-devops) | MIT | General inspiration for lab flow (roles, rolling deploys); all text and code written fresh |
| AWS | [iam-veeramalla/aws-devops-zero-to-hero](https://github.com/iam-veeramalla/aws-devops-zero-to-hero) | Apache-2.0 | Topic order and job-focused scenario ideas (no text copied) |
| AWS | [open-guides/og-aws](https://github.com/open-guides/og-aws) | CC-BY-4.0 | Ideas for common gotchas (NAT cost, S3 ARNs) written in our own words |
| Git & GitHub | [arslanbilal/git-cheat-sheet](https://github.com/arslanbilal/git-cheat-sheet) | MIT | Ideas for which commands to include in the cheat sheet |
| Git & GitHub | [tiimgreen/github-cheat-sheet](https://github.com/tiimgreen/github-cheat-sheet) | MIT | Ideas for GitHub-specific tips (forks, upstream, PR features) |
| Jenkins | [iam-veeramalla/Jenkins-Zero-To-Hero](https://github.com/iam-veeramalla/Jenkins-Zero-To-Hero) | MIT | Topic ideas for the learning order (install, agents, Docker-based builds, end-to-end CI/CD) |
| Apache Kafka | [apache/kafka docker examples](https://apache.googlesource.com/kafka/+/trunk/docker/examples/docker-compose-files/single-node/plaintext/docker-compose.yml) | Apache-2.0 | Environment-variable layout for the KRaft docker compose lab |
| Apache Kafka | [Strimzi quickstarts](https://strimzi.io/quickstarts/) | Apache-2.0 | Command sequence for the Strimzi lab |
| Kubernetes | [dgkanatsios/CKAD-exercises](https://github.com/dgkanatsios/CKAD-exercises) | MIT | Topic coverage ideas for the hands-on labs and command quiz questions (all text written fresh). |
| Kubernetes | [learnk8s/kubernetes-production-best-practices](https://github.com/learnk8s/kubernetes-production-best-practices) | MIT | Checklist ideas for the advanced lessons on probes, resources, security and scaling (all text written fresh). |
| Linux | [trimstray/test-your-sysadmin-skills](https://github.com/trimstray/test-your-sysadmin-skills) | MIT | Ideas for troubleshooting scenarios and advanced interview topics (answers written fresh) |
| Linux | [chassing/linux-sysadmin-interview-questions](https://github.com/chassing/linux-sysadmin-interview-questions) | Unlicense | Checklist of common sysadmin interview topics (answers written fresh) |
| Linux | [bobbyiliev/introduction-to-bash-scripting](https://github.com/bobbyiliev/introduction-to-bash-scripting) | MIT | Order of bash scripting topics for the scripting lesson |
| Prometheus | [Prometheus Operator getting-started guide](https://prometheus-operator.dev/docs/developer/getting-started/) | Apache-2.0 | Lab 5 uses the same public sample app image and ServiceMonitor layout |
| Terraform | [antonbabenko/terraform-best-practices](https://github.com/antonbabenko/terraform-best-practices) | Apache-2.0 | Ideas for repository layout and naming conventions (rewritten in our own words) |
[bregman-arie/devops-exercises](https://github.com/bregman-arie/devops-exercises) is linked as a resource only. Its licence does not allow changed versions, so nothing was adapted from it.

## How it's built

A static site with no build step: plain HTML, CSS and JavaScript modules. Content lives in JSON.

```
index.html, css/, js/          the app (js/app.js = screens, js/md.js = text formatting, js/i18n.js = button words)
data/topics/<id>.json          one file per topic (format: CONTENT_SCHEMA.md)
data/paths.json                job paths
data/projects.json             portfolio projects
data/videos.json               YouTube videos per topic
data/catalog.json, search.json generated by scripts/build-index.mjs
scripts/validate.mjs           checks every topic file (both languages present, counts, answers)
tests/app.test.mjs             headless test: renders every screen and answers every quiz question
sw.js, manifest.webmanifest    offline and home-screen support
```

### Change or add content

1. Edit `data/topics/<id>.json` (or add a new file following `CONTENT_SCHEMA.md`).
2. `node scripts/validate.mjs` — fix anything it reports.
3. `node scripts/build-index.mjs` — rebuilds the catalog and search index.
4. `npm install && npm test` — runs the headless test.
5. Commit and push. GitHub Pages updates in a minute or two.

Run locally: `python3 -m http.server 8000`, then open http://localhost:8000.

## Ideas for the next iterations

- Native Telugu review, and Telugu audio for lessons.
- Azure topic; more depth on GitHub Actions, Helm and Argo CD.
- Timed mock exams and spaced repetition for interview questions.
- Run the remaining labs end to end and add screenshots.

## Licence

MIT (see `LICENSE`). Linked resources belong to their owners.
