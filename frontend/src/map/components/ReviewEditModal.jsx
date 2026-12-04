import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useApp } from "../AppContext.jsx";
import { useReviewDraft } from "../reviews.js";
import { DraftPhotos, StarButtons } from "./ReviewFormParts.jsx";

// 마이페이지 리뷰 수정 창 (예전 화면 가운데 수정 모달 그대로).
export default function ReviewEditModal({ target, onClose }) {
    const { showToast } = useApp();
    const { review, placeId, placeName } = target;
    const draft = useReviewDraft({ ...review, rating: Number(review.rating) || 5 }, showToast);
    const textRef = useRef(null);

    useEffect(() => {
        document.body.classList.add("mypage-review-edit-open");
        requestAnimationFrame(() => textRef.current?.focus());
        return () => document.body.classList.remove("mypage-review-edit-open");
    }, []);

    const save = async () => {
        if (await draft.saveEdit(placeId, review.reviewId)) onClose();
    };

    return createPortal(
        <div className="mypage-review-edit-modal">
            <div className="mypage-review-edit-backdrop" onClick={onClose}></div>
            <section className="mypage-review-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="myPageReviewEditTitle">
                <div className="mypage-review-edit-header">
                    <div>
                        <span className="mypage-review-edit-label">CHEESE REVIEW</span>
                        <h2 id="myPageReviewEditTitle">리뷰 수정</h2>
                        <p className="mypage-review-edit-place">{placeName || `장소 #${placeId}`}</p>
                    </div>
                    <button type="button" className="mypage-review-edit-close" aria-label="닫기" onClick={onClose}>×</button>
                </div>

                <div className="mypage-review-edit-section">
                    <div className="mypage-review-edit-section-title">별점</div>
                    <StarButtons rating={draft.rating} onChange={draft.setRating} className="mypage-review-edit-stars" />
                </div>

                <div className="mypage-review-edit-section">
                    <div className="mypage-review-edit-section-title">리뷰 내용</div>
                    <textarea ref={textRef} className="mypage-review-edit-textarea" maxLength={500} placeholder="리뷰 내용을 입력해주세요."
                        value={draft.content} onChange={event => draft.setContent(event.target.value)} />
                    <div className="mypage-review-edit-character-count">{draft.content.length} / 500</div>
                </div>

                <div className="mypage-review-edit-section">
                    <DraftPhotos draft={draft} prefix="mypage-review-edit"
                        title={<div className="mypage-review-edit-section-title">사진</div>}
                        empty={(
                            <div className="mypage-review-edit-photo-empty">
                                <i className="ti ti-photo"></i>
                                <span>사진을 추가해보세요.</span>
                            </div>
                        )} />
                </div>

                <div className="mypage-review-edit-footer">
                    <button type="button" className="mypage-review-edit-cancel" onClick={onClose}>취소</button>
                    <button type="button" className="mypage-review-edit-save" onClick={save}>수정 완료</button>
                </div>
            </section>
        </div>,
        document.body
    );
}
