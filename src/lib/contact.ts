/* One place for every way a visitor can reach the owner. Email works for everyone; GitHub issues for those who prefer them. */
const MAIL = "matt@greendeck.io"
const mail = (subject: string, body = "") =>
  `mailto:${MAIL}?subject=${encodeURIComponent(`Maritime Robotics Atlas - ${subject}`)}${body ? `&body=${encodeURIComponent(body)}` : ""}`

export const REPO = "https://github.com/msh-run/maritime-robotics-atlas"
export const CONTACT = {
  email: MAIL,
  feedback: mail("Feedback", "What worked, what didn't, or what's wrong:\n\nPage or entry (link if you have it):\n"),
  feature: mail("Feature request", "What would you like the atlas to do?\n\nWho is it for (your seat: Navy buyer, shipyard, builder, robotics, supplier, investor, other)?\n\nWhat would you use it for?\n"),
  hello: mail("Hello"),
  issues: `${REPO}/issues/new/choose`,
  linkedin: "https://www.linkedin.com/company/greendeck-launch-partners",
  greendeck: "https://www.greendeck.io/",
}
