import { useState } from "react";
import { useLanguage, formatPhone, LANGUAGES } from "../i18n.js";
import "../styles/signup.css";

const messages = {
    ko: {
        visualTitle: "도쿄의 좋은 장소를\n나만의 지도에 담아보세요.",
        visualDescription: "좋아요한 장소와 리뷰를 저장하고, 나중에 다시 편하게 찾아볼 수 있어요.",
        signupTitle: "회원가입",
        signupDescription: "치즈맵에서 사용할 정보를 입력해주세요.",
        name: "이름", nickname: "닉네임", email: "이메일", password: "비밀번호",
        passwordConfirm: "비밀번호 확인", phone: "전화번호", birth: "생년월일", gender: "성별",
        male: "남성", female: "여성", required: "필수",
        termsAgreement: "이용약관과 개인정보 처리방침에 동의합니다.",
        signupButton: "회원가입", alreadyAccount: "이미 계정이 있나요?", login: "로그인",
        backHome: "치즈맵으로 돌아가기", namePlaceholder: "이름을 입력하세요",
        nicknamePlaceholder: "닉네임을 입력하세요", passwordPlaceholder: "6자 이상 입력하세요",
        passwordConfirmPlaceholder: "비밀번호를 다시 입력하세요", passwordToggleAria: "비밀번호 표시 전환",
        mainAria: "메인으로 돌아가기",
        errorName: "이름을 입력해주세요.", errorNickname: "닉네임을 입력해주세요.",
        errorEmail: "올바른 이메일 형식으로 입력해주세요.", errorPassword: "비밀번호는 6자 이상 입력해주세요.",
        errorPasswordConfirm: "비밀번호가 서로 일치하지 않습니다.", errorPhone: "전화번호를 정확하게 입력해주세요.",
        errorBirth: "생년월일을 선택해주세요.", errorGender: "성별을 선택해주세요.",
        errorTerms: "필수 약관에 동의해주세요.", errorForm: "입력한 정보를 다시 확인해주세요.",
        success: "회원가입이 완료되었습니다. 로그인 화면으로 이동합니다.",
        signupFailed: "회원가입에 실패했습니다."
    },
    ja: {
        visualTitle: "東京の素敵な場所を\n自分だけの地図に保存しましょう。",
        visualDescription: "いいねした場所やレビューを保存し、あとで簡単に見つけられます。",
        signupTitle: "会員登録", signupDescription: "CHEESE MAPで使用する情報を入力してください。",
        name: "名前", nickname: "ニックネーム", email: "メールアドレス", password: "パスワード",
        passwordConfirm: "パスワード確認", phone: "電話番号", birth: "生年月日", gender: "性別",
        male: "男性", female: "女性", required: "必須",
        termsAgreement: "利用規約とプライバシーポリシーに同意します。",
        signupButton: "会員登録", alreadyAccount: "すでにアカウントをお持ちですか？", login: "ログイン",
        backHome: "CHEESE MAPに戻る", namePlaceholder: "名前を入力してください",
        nicknamePlaceholder: "ニックネームを入力してください", passwordPlaceholder: "6文字以上入力してください",
        passwordConfirmPlaceholder: "パスワードをもう一度入力してください", passwordToggleAria: "パスワード表示切替",
        mainAria: "メインに戻る",
        errorName: "名前を入力してください。", errorNickname: "ニックネームを入力してください。",
        errorEmail: "正しいメールアドレスを入力してください。", errorPassword: "パスワードは6文字以上で入力してください。",
        errorPasswordConfirm: "パスワードが一致しません。", errorPhone: "電話番号を正しく入力してください。",
        errorBirth: "生年月日を選択してください。", errorGender: "性別を選択してください。",
        errorTerms: "必須項目に同意してください。", errorForm: "入力内容をもう一度確認してください。",
        success: "会員登録が完了しました。ログイン画面に移動します。", signupFailed: "会員登録に失敗しました。"
    },
    en: {
        visualTitle: "Save great places in Tokyo\nto your own map.",
        visualDescription: "Save liked places and reviews so you can easily find them later.",
        signupTitle: "Create account", signupDescription: "Enter the information you want to use on CHEESE MAP.",
        name: "Name", nickname: "Nickname", email: "Email", password: "Password",
        passwordConfirm: "Confirm password", phone: "Phone", birth: "Date of birth", gender: "Gender",
        male: "Male", female: "Female", required: "Required",
        termsAgreement: "I agree to the Terms of Use and Privacy Policy.",
        signupButton: "Create account", alreadyAccount: "Already have an account?", login: "Log in",
        backHome: "Back to CHEESE MAP", namePlaceholder: "Enter your name",
        nicknamePlaceholder: "Enter your nickname", passwordPlaceholder: "Enter at least 6 characters",
        passwordConfirmPlaceholder: "Enter your password again", passwordToggleAria: "Toggle password visibility",
        mainAria: "Back to home",
        errorName: "Please enter your name.", errorNickname: "Please enter your nickname.",
        errorEmail: "Please enter a valid email address.", errorPassword: "Password must be at least 6 characters.",
        errorPasswordConfirm: "Passwords do not match.", errorPhone: "Please enter a valid phone number.",
        errorBirth: "Please select your date of birth.", errorGender: "Please select your gender.",
        errorTerms: "Please agree to the required terms.", errorForm: "Please check the information you entered.",
        success: "Your account has been created. Opening the login screen.", signupFailed: "Sign-up failed."
    }
};

const EMPTY_FORM = {
    userName: "", userNickname: "", email: "", password: "", passwordConfirm: "",
    phone: "", birth: "", SEX: "", agreeTerms: false
};

function goToLogin() {
    sessionStorage.setItem("cheeseMapOpenLogin", "1");
    window.location.href = "/?login=1";
}

export default function Signup() {
    const { language, setLanguage, t } = useLanguage(messages);
    const [form, setForm] = useState(EMPTY_FORM);
    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState({ text: "", type: "" });
    const [shown, setShown] = useState({ password: false, passwordConfirm: false });
    const [submitting, setSubmitting] = useState(false);

    const update = event => {
        const { name, type, value, checked } = event.target;
        setForm(prev => ({
            ...prev,
            [name]: type === "checkbox" ? checked : name === "phone" ? formatPhone(value) : value
        }));
    };

    const changeLanguage = next => {
        setLanguage(next);
        setErrors({});
        setMessage({ text: "", type: "" });
    };

    const handleSubmit = async event => {
        event.preventDefault();
        const userName = form.userName.trim();
        const userNickname = form.userNickname.trim();
        const email = form.email.trim();
        const phone = form.phone.replace(/\D/g, "");

        const next = {};
        if (!userName) next.userName = t("errorName");
        if (!userNickname) next.userNickname = t("errorNickname");
        if (!/^\S+@\S+\.\S+$/.test(email)) next.email = t("errorEmail");
        if (form.password.length < 6) next.password = t("errorPassword");
        if (form.password !== form.passwordConfirm) next.passwordConfirm = t("errorPasswordConfirm");
        if (phone.length < 10) next.phone = t("errorPhone");
        if (!form.birth) next.birth = t("errorBirth");
        if (form.SEX !== "true" && form.SEX !== "false") next.SEX = t("errorGender");
        if (!form.agreeTerms) next.agreeTerms = t("errorTerms");

        setErrors(next);
        if (Object.keys(next).length) {
            setMessage({ text: t("errorForm"), type: "error" });
            document.querySelector(`#signupForm [name="${Object.keys(next)[0]}"]`)?.focus();
            return;
        }

        setMessage({ text: "", type: "" });
        setSubmitting(true);
        try {
            const response = await fetch("/user/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userName, userNickname, password: form.password, email, phone,
                    birth: form.birth, SEX: form.SEX === "true", isAdmin: false
                })
            });
            const contentType = response.headers.get("content-type") || "";
            const data = contentType.includes("application/json")
                ? await response.json().catch(() => null)
                : await response.text().catch(() => "");

            if (!response.ok) {
                throw new Error(data?.msg || data?.message || data?.error
                    || (typeof data === "string" ? data : "") || t("signupFailed"));
            }

            setMessage({ text: t("success"), type: "success" });
            setTimeout(goToLogin, 600);
        } catch (error) {
            setMessage({ text: error.message || t("signupFailed"), type: "error" });
        } finally {
            setSubmitting(false);
        }
    };

    const textField = (name, icon, labelKey, props, full = false) => (
        <label className={`field${full ? " full" : ""}`}>
            <span><span>{t(labelKey)}</span> <b>*</b></span>
            <div className={`input-wrap${errors[name] ? " is-error" : ""}`}>
                <i className={`ti ${icon}`}></i>
                <input id={name} name={name} value={form[name]} onChange={update} required {...props} />
            </div>
            <small className="field-error">{errors[name] || ""}</small>
        </label>
    );

    const passwordField = (name, icon, labelKey, placeholderKey) => (
        <label className="field">
            <span><span>{t(labelKey)}</span> <b>*</b></span>
            <div className={`input-wrap${errors[name] ? " is-error" : ""}`}>
                <i className={`ti ${icon}`}></i>
                <input
                    type={shown[name] ? "text" : "password"} id={name} name={name}
                    value={form[name]} onChange={update} minLength={6}
                    placeholder={t(placeholderKey)} autoComplete="new-password" required
                />
                <button
                    type="button" className="password-toggle" aria-label={t("passwordToggleAria")}
                    onClick={() => setShown(prev => ({ ...prev, [name]: !prev[name] }))}
                >
                    <i className={`ti ${shown[name] ? "ti-eye-off" : "ti-eye"}`}></i>
                </button>
            </div>
            <small className="field-error">{errors[name] || ""}</small>
        </label>
    );

    return (
        <main className="signup-page">
            <section className="signup-visual" aria-label="CHEESE MAP 소개">
                <a href="/" className="signup-brand" aria-label="CHEESE MAP 메인으로 이동">
                    <img src="/png/cheese-map-logo.png" alt="CHEESE MAP 로고" />
                    <span>
                        <strong>CHEESE MAP</strong>
                        <small>チーズマップ</small>
                    </span>
                </a>

                <div className="visual-copy">
                    <span className="eyebrow">JOIN CHEESE MAP</span>
                    <h1>
                        {t("visualTitle").split("\n").map((line, i) => (
                            <span key={i}>{i > 0 && <br />}{line}</span>
                        ))}
                    </h1>
                    <p>{t("visualDescription")}</p>
                </div>

                <div className="visual-cheese" aria-hidden="true">
                    <i className="ti ti-map-pin-filled"></i>
                </div>
            </section>

            <section className="signup-panel">
                <div className="signup-card">
                    <div className="signup-topbar">
                        <div className="mobile-brand">
                            <a href="/" aria-label={t("mainAria")}>
                                <img src="/png/cheese-map-logo.png" alt="" />
                                <strong>CHEESE MAP</strong>
                            </a>
                        </div>

                        <div className="language-switcher" role="group" aria-label="Language">
                            {LANGUAGES.map(([code, label]) => (
                                <button
                                    key={code} type="button"
                                    className={`language-option${code === language ? " is-active active" : ""}`}
                                    aria-pressed={code === language}
                                    onClick={() => changeLanguage(code)}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="signup-heading">
                        <span>CREATE ACCOUNT</span>
                        <h2>{t("signupTitle")}</h2>
                        <p>{t("signupDescription")}</p>
                    </div>

                    <form id="signupForm" noValidate onSubmit={handleSubmit}>
                        <div className="form-grid">
                            {textField("userName", "ti-user", "name", { type: "text", maxLength: 30, placeholder: t("namePlaceholder"), autoComplete: "name" })}
                            {textField("userNickname", "ti-mood-smile", "nickname", { type: "text", maxLength: 20, placeholder: t("nicknamePlaceholder") })}
                            {textField("email", "ti-mail", "email", { type: "email", placeholder: "cheese@example.com", autoComplete: "email" }, true)}
                            {passwordField("password", "ti-lock", "password", "passwordPlaceholder")}
                            {passwordField("passwordConfirm", "ti-lock-check", "passwordConfirm", "passwordConfirmPlaceholder")}
                            {textField("phone", "ti-phone", "phone", { type: "tel", maxLength: 13, placeholder: "010-0000-0000", autoComplete: "tel" })}
                            {textField("birth", "ti-calendar", "birth", { type: "date" })}

                            <fieldset className={`field full sex-field${errors.SEX ? " is-error" : ""}`}>
                                <legend><span>{t("gender")}</span> <b>*</b></legend>
                                <div className="sex-options">
                                    {[["true", "ti-gender-male", "male"], ["false", "ti-gender-female", "female"]].map(([value, icon, key]) => (
                                        <label key={value}>
                                            <input type="radio" name="SEX" value={value} checked={form.SEX === value} onChange={update} />
                                            <span><i className={`ti ${icon}`}></i><span>{t(key)}</span></span>
                                        </label>
                                    ))}
                                </div>
                                <small className="field-error sex-error">{errors.SEX || ""}</small>
                            </fieldset>
                        </div>

                        <label className="agree-row">
                            <input type="checkbox" id="agreeTerms" name="agreeTerms" checked={form.agreeTerms} onChange={update} required />
                            <span className="custom-check"><i className="ti ti-check"></i></span>
                            <span><b>{t("required")}</b> <span>{t("termsAgreement")}</span></span>
                        </label>
                        <small className="field-error terms-error">{errors.agreeTerms || ""}</small>

                        <p className={`form-message${message.type ? ` ${message.type}` : ""}`} aria-live="polite">{message.text}</p>

                        <button type="submit" className="signup-submit" disabled={submitting}>
                            <span>{t("signupButton")}</span>
                            <i className="ti ti-arrow-right"></i>
                        </button>
                    </form>

                    <div className="login-guide">
                        <span>{t("alreadyAccount")}</span>
                        <a href="/?login=1" onClick={event => { event.preventDefault(); goToLogin(); }}>{t("login")}</a>
                    </div>

                    <a href="/" className="back-home">
                        <i className="ti ti-arrow-left"></i>
                        <span>{t("backHome")}</span>
                    </a>
                </div>
            </section>
        </main>
    );
}
