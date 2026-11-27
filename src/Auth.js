import { createContext, useContext, useState } from "react";

const LanguageContext = createContext();

function App() {
  const [language, setLanguage] = useState("en");

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      <Navbar />
    </LanguageContext.Provider>
  );
}

function Navbar() {
  const { language, setLanguage } = useContext(LanguageContext);

  return (
    <>
      <h2>{language === "en" ? "Hello" : "Hola"}</h2>

      <button onClick={() => setLanguage("es")}>
        Spanish
      </button>
    </>
  );
}