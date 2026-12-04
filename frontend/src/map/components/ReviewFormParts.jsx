import { useRef } from "react";

// 리뷰 작성/수정 창이 같이 쓰는 별점 버튼.
export function StarButtons({ rating, onChange, className }) {
    return (
        <div className={className}>
            {[1, 2, 3, 4, 5].map(value => (
                <button key={value} type="button" className={value <= rating ? "selected" : ""} onClick={() => onChange(value)}>
                    {value <= rating ? "★" : "☆"}
                </button>
            ))}
        </div>
    );
}

// 리뷰 수정 사진 목록 (장소 패널 / 마이페이지). 두 곳은 CSS 클래스 앞부분(prefix)만 다르다.
export function DraftPhotos({ draft, prefix, title, empty }) {
    const fileRef = useRef(null);
    const total = draft.kept.length + draft.previews.length;
    const photo = (url, alt, onRemove) => (
        <div key={url} className={`${prefix}-photo`}>
            <img src={url} alt={alt} />
            <button type="button" className={`${prefix}-photo-delete`} aria-label="사진 삭제" onClick={onRemove}>×</button>
        </div>
    );

    return (
        <>
            <div className={`${prefix}-photo-header`}>
                {title}
                <span>{total}장</span>
            </div>
            <div className={`${prefix}-photos`}>
                {!total && empty}
                {draft.kept.map((item, index) => photo(item.url, "기존 리뷰 사진", () => draft.removeKept(index)))}
                {draft.previews.map((url, index) => photo(url, "새 리뷰 사진", () => draft.removeNew(index)))}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={event => { draft.add(event.target.files); event.target.value = ""; }} />
            <button type="button" className={`${prefix}-add-photo`} onClick={() => fileRef.current?.click()}>
                <i className="ti ti-camera-plus"></i> 사진 추가
            </button>
        </>
    );
}
