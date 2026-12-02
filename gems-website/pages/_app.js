import '../styles/globals.css';
import '../styles/partners.css';
import '../styles/events.css';
import '../styles/subprojects.css';
import '../styles/media-page.css';
import '../styles/get-involved.css';
import '../styles/admin.css';
import MobileNav from '../components/MobileNav';

export default function App({ Component, pageProps }) {
  return (
    <>
      <Component {...pageProps} />
      <MobileNav />
    </>
  );
}
