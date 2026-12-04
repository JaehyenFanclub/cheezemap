import { useEffect, useRef } from "react";
import { useApp } from "../AppContext.jsx";

// 예전 .modal-backdrop/.modal 마크업 그대로. 항상 렌더링해 두고 show 클래스로 열고 닫는다 (CSS 전환 효과 유지).
// onClose: 닫기(× / 바깥 클릭) 대신 할 일. 없으면 그냥 닫는다.
export default function Modal({ id, name, className, labelledBy, onClose, children }) {
    const { modal, closeModal: closeAll } = useApp();
    const closeModal = onClose || closeAll;
    const open = modal === name;
    const boxRef = useRef(null);

    // 열리면 첫 입력칸에 포커스
    useEffect(() => {
        if (!open) return;
        const timer = setTimeout(() => boxRef.current?.querySelector("input")?.focus(), 50);
        return () => clearTimeout(timer);
    }, [open]);

    return (
        <div
            id={id}
            className={`modal-backdrop${open ? " show" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            onClick={event => event.target === event.currentTarget && closeModal()}
        >
            <div className={`modal ${className}`} ref={boxRef}>
                <button type="button" className="modal-close" aria-label="닫기" onClick={closeModal}>×</button>
                {children}
            </div>
        </div>
    );
}
