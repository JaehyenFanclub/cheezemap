import { useApp, useEscapeKey } from "../AppContext.jsx";
import optionsHtml from "./share-options.html?raw";

export const SHARE_QUERY_KEY = "sharedPlace";

const NO_ADDRESS = { ko: "주소 정보 없음", ja: "住所情報なし", en: "No address" };

// 공유 링크: Google 장소 ID로 같은 장소를 다시 열고, 이름/좌표는 상세 조회가 실패할 때 쓴다.
function buildShareUrl(info) {
    const url = new URL(window.location.pathname, window.location.origin);
    if (info.googlePlaceId) url.searchParams.set(SHARE_QUERY_KEY, info.googlePlaceId);
    if (info.name) url.searchParams.set("placeName", info.name);
    if (Number.isFinite(info.lat)) url.searchParams.set("placeLat", String(info.lat));
    if (Number.isFinite(info.lng)) url.searchParams.set("placeLng", String(info.lng));
    return url.toString();
}

async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
}

// 장소 공유 시트. 버튼 모양(브랜드 SVG)은 예전 마크업을 그대로 쓰고 클릭은 data-place-share-provider로 구분한다.
export default function ShareSheet({ info, onClose }) {
    const { language, showToast } = useApp();
    const open = Boolean(info);
    useEscapeKey(onClose, open);

    const copy = async url => {
        try {
            await copyText(url);
            showToast("toast.linkCopied");
            return true;
        } catch (error) {
            console.error("장소 공유 링크 복사 실패:", error);
            showToast("toast.linkFailed");
            return false;
        }
    };

    const handleOption = async event => {
        const provider = event.target.closest("[data-place-share-provider]")?.dataset.placeShareProvider;
        if (!provider || !info) return;
        const url = buildShareUrl(info);
        const text = [info.name, info.address, "CHEESE MAP"].filter(Boolean).join("\n");

        if (provider === "line") {
            window.open(`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}`, "_blank", "noopener,noreferrer");
        } else if (provider === "x") {
            window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank", "noopener,noreferrer");
        } else if (provider === "copy") {
            if (await copy(url)) onClose();
        } else if (typeof navigator.share === "function") {
            try {
                await navigator.share({ title: info.name, text, url });
                onClose();
            } catch (error) {
                if (error?.name !== "AbortError") console.error("시스템 공유 실패:", error);
            }
        } else if (await copy(url)) {
            // PC 브라우저처럼 시스템 공유가 없으면 붙여넣을 링크를 복사해 둔다.
            if (provider === "kakao") showToast("카카오톡에 붙여넣을 링크를 복사했습니다.");
            if (provider === "instagram") showToast("Instagram에 붙여넣을 링크를 복사했습니다.");
        }
    };

    return (
        <div className={`place-share-modal${open ? " show" : ""}`} aria-hidden={!open}>
            <button type="button" className="place-share-backdrop" aria-label="공유창 닫기" onClick={onClose}></button>
            <section className="place-share-sheet" role="dialog" aria-modal="true" aria-labelledby="placeShareTitle">
                <div className="place-share-head">
                    <div>
                        <span>SHARE PLACE</span>
                        <h3 id="placeShareTitle">장소 공유</h3>
                    </div>
                    <button type="button" className="place-share-close" aria-label="닫기" onClick={onClose}>
                        <i className="ti ti-x"></i>
                    </button>
                </div>
                <div className="place-share-place">
                    <strong>{info?.name}</strong>
                    <span>{info?.address || NO_ADDRESS[language]}</span>
                </div>
                {/* 예전 공유 버튼 마크업 (정적 파일, 사용자 입력 없음) */}
                <div style={{ display: "contents" }} onClick={handleOption} dangerouslySetInnerHTML={{ __html: optionsHtml }} />
            </section>
        </div>
    );
}
