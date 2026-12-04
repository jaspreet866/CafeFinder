import './App.css';
import { useState, useEffect } from 'react';
import { Header } from './header';
import { Routee } from './routes';
import { Footer } from './footer';
import AOS from 'aos';
import { Context } from './usecontext';
import { useLocation, useNavigate } from 'react-router-dom';
import { Chatbot } from './chatbot';
import { clearAuthSession, getAuthToken, isTokenExpired, parseJwtPayload } from './apiConfig';

function App() {
  const [id, setid] = useState("");
  const [mail, setmail] = useState("");
  const [utype, setutype] = useState("");
  const [authReady, setAuthReady] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const token = getAuthToken();
    if (token && !isTokenExpired(token)) {
      const decode = parseJwtPayload(token);
      if (decode) {
        setid(decode.id || "");
        setmail(decode.mail || "");
        setutype(decode.usrtype || "");
      }
    } else if (token) {
      clearAuthSession();
    }
    setAuthReady(true);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setid("");
      setmail("");
      setutype("");
      if (location.pathname !== "/login") {
        navigate("/login", { replace: true });
      }
    };

    window.addEventListener("workwave:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("workwave:unauthorized", handleUnauthorized);
  }, [location.pathname, navigate]);

  useEffect(() => {
    AOS.init({
      duration: 750,
      easing: "ease-out-cubic",
      once: true,
      offset: 80
    });
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    AOS.refreshHard();
  }, [location.pathname]);

  return (
    <div className="App">
      <Context.Provider value={{ id, mail, utype, authReady, setid, setmail, setutype }}>
        <Header></Header>
        <Routee></Routee>
        <Footer></Footer>
        <Chatbot></Chatbot>
      </Context.Provider>
    </div>
  );
}

export default App;
