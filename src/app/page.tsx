/**
 * Blackout's homepage.
 * Displays the landing page with an introduction and a link to the workspace.
 */

import HomeHeading from "./_homepage/components/HomeHeading";
import HomeDescription from "./_homepage/components/HomeDescription";
import HomeActions from "./_homepage/components/HomeActions";

import styles from "./page.module.css";

/**
 * Renders the homepage.
 *
 * @returns The homepage.
 */
export default function Home() {
  return (
    <main className={styles.landing}>
      <section className={styles["landing-content"]}>
        <HomeHeading />
        <HomeDescription />
        <HomeActions />
      </section>
    </main>
  );
}
