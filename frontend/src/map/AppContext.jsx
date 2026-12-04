import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { translations } from "./translations.js";
import { STORAGE_KEYS } from "./storage.js";

const AppContext = createContext(null);

const isLanguage = value => Boolean(translations[value]);
const initialLanguage = () => {
    const saved = localStorage.getItem(STORAGE_KEYS.language);
    return isLanguage(saved) ? saved : "ko";
};

export function AppProvider({ children }) {
    const [language, setLanguageState] = useState(initialLanguage);
    const [darkMode, setDarkMode] = useState(() => localStorage.getItem(STORAGE_KEYS.darkMode) === "true");
    const [toast, setToast] = useState({ message: "", visible: false });
    const toastTimer = useRef(null);
    // 열린 모달 이름 (login, mypage, settings …). 한 번에 하나만 연다.
    const [modal, setModal] = useState(null);
    // 지도 로딩 화면이 사라졌는지. 로딩 중에 띄운 토스트는 가려지므로 그 뒤로 미룬다.
    const [loaded, setLoaded] = useState(false);

    const t = useCallback(
        key => translations[language]?.[key] || translations.ko[key] || key,
        [language]
    );

    const setLanguage = useCallback(next => {
        const nextLanguage = isLanguage(next) ? next : "ko";
        localStorage.setItem(STORAGE_KEYS.language, nextLanguage);
        // Google Maps JS API의 언어는 로드 후 바꿀 수 없어서, 다르면 새로고침한다.
        if (window.googleMapsApiLanguage && window.googleMapsApiLanguage !== nextLanguage) {
            location.reload();
            return;
        }
        setLanguageState(nextLanguage);
    }, []);

    const toggleDarkMode = useCallback(() => {
        setDarkMode(prev => {
            localStorage.setItem(STORAGE_KEYS.darkMode, String(!prev));
            return !prev;
        });
    }, []);

    // 지도 콜백처럼 오래 사는 핸들러에서도 최신 언어를 쓰도록 ref로 둔다.
    const languageRef = useRef(language);
    languageRef.current = language;

    // 번역 키를 넘기면 번역하고, 아니면 그대로 보여 준다.
    const showToast = useCallback((messageOrKey, durationMs = 2000) => {
        const message = translations[languageRef.current]?.[messageOrKey] || translations.ko[messageOrKey] || messageOrKey;
        setToast({ message, visible: true });
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(prev => ({ ...prev, visible: false })), durationMs);
    }, []);

    const [pendingToast, setPendingToast] = useState(null);
    const showToastAfterLoading = useCallback((messageOrKey, durationMs = 3500) => {
        setPendingToast({ messageOrKey, durationMs });
    }, []);
    useEffect(() => {
        if (!loaded || !pendingToast) return;
        // 지도 로드 토스트가 먼저 뜨므로 조금 늦춰서 이 메시지가 보이게 한다.
        // 상태를 비우면 이 effect가 다시 돌기 때문에 타이머는 cleanup으로 취소하지 않는다.
        setTimeout(() => showToast(pendingToast.messageOrKey, pendingToast.durationMs), 450);
        setPendingToast(null);
    }, [loaded, pendingToast, showToast]);

    const closeModal = useCallback(() => setModal(null), []);
    useEscapeKey(closeModal);

    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    useEffect(() => {
        document.body.classList.toggle("dark", darkMode);
    }, [darkMode]);

    const value = useMemo(
        () => ({
            language, setLanguage, t, darkMode, toggleDarkMode, toast, showToast, showToastAfterLoading,
            modal, openModal: setModal, closeModal, loaded, setLoaded
        }),
        [language, setLanguage, t, darkMode, toggleDarkMode, toast, showToast, showToastAfterLoading, modal, closeModal, loaded]
    );

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);

// 열려 있는 동안 ESC 키로 닫는다 (모달, 공유창, 사진 보기).
export function useEscapeKey(onEscape, active = true) {
    useEffect(() => {
        if (!active) return;
        const onKey = event => event.key === "Escape" && onEscape();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onEscape, active]);
}
