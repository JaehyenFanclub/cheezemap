import { useCallback, useEffect, useState } from "react";
import { useApp } from "../AppContext.jsx";
import { useAuth } from "../AuthContext.jsx";
import Modal from "./Modal.jsx";
import { getAutoPlace, poiCategoryLabel, searchPlaces } from "../googlePlaces.js";
import {
    addGroupPlace, categoryPreset, cloneGroup, deleteGroup, formatGroupDate, getPlaceMemo, groupDateNow, groupShareUrl,
    inputToGroupDate, loadGroups, saveGroup, savePlaceMemo, sharedGroupId, syncGroupPlaces
} from "../groups.js";

// 그룹 관리(예전 groups.js). 문구는 예전 페이지처럼 한국어만 있다.
// shortcut: 그룹 화면 문구는 한국어 고정 (예전과 같음). 일본어/영어 사용자가 생기면 translations로 옮긴다.

const rowItem = (placeId, row) => ({
    key: `place:${placeId}`, placeId, row,
    name: row?.placeName || `장소 #${placeId}`, category: row?.placeCategory || "", address: row?.placeAddress || ""
});

// 지금 열린 장소 → 그룹 저장 화면에 쓸 정보.
function placeView(place, language) {
    const poi = place?.poi;
    const auto = place?.autoPlace;
    const label = poiCategoryLabel(poi, language, place?.forceTransport);
    const preset = categoryPreset(label, poi?.primaryType, auto?.placeCategory);
    const avg = Number(auto?.avgRating);
    const rating = avg > 0 ? avg : Number(poi?.rating);
    const reviewCount = Number(auto?.reviewCount);
    const info = [];
    const address = poi?.formattedAddress || auto?.placeAddress || "";
    if (address) info.push({ icon: "ti-map-pin", label: "주소", value: address, wide: true });
    const ratingText = [rating > 0 ? `★ ${rating.toFixed(1)}` : "", reviewCount > 0 ? `리뷰 ${reviewCount.toLocaleString()}개` : ""].filter(Boolean).join(" · ");
    if (ratingText) info.push({ icon: "ti-star", label: "평점", value: ratingText });
    info.push({ icon: preset.icon, label: "분류", value: preset.detail });
    return {
        name: place?.name || "장소", preset, info, row: auto, googlePlaceId: place?.googlePlaceId || "",
        placeId: Number(auto?.placeId) > 0 ? Number(auto.placeId) : null,
        rating: rating > 0 ? rating.toFixed(1) : "", reviews: reviewCount > 0 ? `리뷰 ${reviewCount.toLocaleString()}개` : ""
    };
}

// Google 장소는 저장할 때 우리 DB 장소로 연결한다 (없으면 서버가 만든다).
const resolvePlaceId = async item => item.placeId || Number((await getAutoPlace(item.googlePlaceId)).placeId);

function PlaceOption({ item, checked, onToggle, className = "" }) {
    return (
        <label className={`group-place-option ${className}${checked ? " selected" : ""}`}>
            <input type="checkbox" name="groupPlace" checked={checked} onChange={() => onToggle(item)} />
            <span className="group-place-check"><i className="ti ti-check"></i></span>
            <span className="group-picker-place-copy">
                <strong>{item.name}</strong>
                <small>{item.category || "장소"}{item.address ? ` · ${item.address}` : ""}</small>
            </span>
        </label>
    );
}

function InfoGrid({ items, itemClass, iconWrap }) {
    return items.map(item => (
        <div key={item.label} className={`${itemClass}${item.wide ? " wide" : ""}`}>
            {iconWrap ? <span className={`${itemClass}-icon`}><i className={`ti ${item.icon}`}></i></span> : <i className={`ti ${item.icon}`}></i>}
            {iconWrap
                ? <span className={`${itemClass}-copy`}><small>{item.label}</small><strong>{item.value}</strong></span>
                : <div><small>{item.label}</small><strong>{item.value}</strong></div>}
        </div>
    ));
}

// 장소 선택: 지금 그룹 장소 / 다른 그룹에서 가져오기(팝업) / Google 검색.
function PlacePicker({ groups, editing, selected, onToggle, results, onSearch }) {
    const [query, setQuery] = useState("");
    const [popup, setPopup] = useState(null);
    const has = item => selected.has(item.key);
    const others = groups.filter(group => group.groupId !== editing?.groupId);

    const search = () => onSearch(query.trim());

    return (
        <div className="group-picker">
            {editing && (
                <section className="group-picker-section group-picker-current-section">
                    <div className="group-picker-section-heading">
                        <div>
                            <strong>현재 저장된 장소</strong>
                            <small>체크를 해제하면 저장할 때 그룹에서 삭제됩니다.</small>
                        </div>
                        <span className="group-picker-current-count">{editing.places.length}곳</span>
                    </div>
                    <div className="group-picker-current-places">
                        {editing.places.length
                            ? editing.places.map(({ placeId, row }) => {
                                const item = rowItem(placeId, row);
                                return <PlaceOption key={item.key} item={item} checked={has(item)} onToggle={onToggle} className="group-picker-current-place" />;
                            })
                            : <div className="group-picker-current-empty">현재 저장된 장소가 없습니다.</div>}
                    </div>
                </section>
            )}

            <section className="group-picker-section">
                <div className="group-picker-section-heading"><div><strong>기존 그룹에서 가져오기</strong></div></div>
                <div className="group-picker-existing-groups">
                    {others.length ? others.map(group => (
                        <button key={group.groupId} type="button" className="group-picker-existing-group" onClick={() => setPopup(group)}>
                            <span className="group-picker-existing-group-icon"><i className="ti ti-users-group"></i></span>
                            <span className="group-picker-existing-group-copy">
                                <strong>{group.groupName}</strong>
                                <small>{group.places.length}곳</small>
                            </span>
                            <i className="ti ti-chevron-right group-picker-chevron"></i>
                        </button>
                    )) : <div className="group-picker-empty-groups">기존 그룹이 없습니다.</div>}
                </div>
            </section>

            <section className="group-picker-section">
                <div className="group-picker-section-heading"><div><strong>장소 검색</strong></div></div>
                <div className="group-picker-search-bar">
                    <i className="ti ti-search"></i>
                    <input type="search" placeholder="예: 신주쿠 카페, 도쿄역" autoComplete="off" value={query}
                        onChange={event => setQuery(event.target.value)}
                        onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); search(); } }} />
                    <button type="button" onClick={search}>검색</button>
                </div>
                <div className="group-picker-search-results">
                    {results.status === "loading" && <div className="group-picker-search-empty"><i className="ti ti-loader-2"></i>검색 중...</div>}
                    {results.status === "error" && <div className="group-picker-search-empty error">{results.message}</div>}
                    {results.status === "done" && !results.items.length && <div className="group-picker-search-empty">검색 결과가 없습니다.</div>}
                    {results.items.map(item => (
                        <PlaceOption key={item.key} item={item} checked={has(item)} onToggle={onToggle} className="group-picker-search-option" />
                    ))}
                </div>
            </section>

            <div className="group-picker-place-modal-backdrop" hidden={!popup} onClick={event => event.target === event.currentTarget && setPopup(null)}>
                {popup && (
                    <div className="group-picker-place-modal" role="dialog" aria-modal="true" aria-labelledby="groupPickerPlaceModalTitle">
                        <button type="button" className="group-picker-place-modal-close" aria-label="닫기" onClick={() => setPopup(null)}>×</button>
                        <div className="group-picker-place-modal-heading">
                            <span className="group-eyebrow">GROUP PLACES</span>
                            <h3 id="groupPickerPlaceModalTitle">{popup.groupName} · 저장된 장소</h3>
                            <p>{popup.places.length}곳</p>
                        </div>
                        <div className="group-picker-place-modal-list">
                            {popup.places.length ? popup.places.map(({ placeId, row }) => {
                                const item = rowItem(placeId, row);
                                return <PlaceOption key={item.key} item={item} checked={has(item)} onToggle={onToggle} className="group-picker-existing-place" />;
                            }) : <div className="group-picker-empty-groups">저장된 장소가 없습니다.</div>}
                        </div>
                        <div className="group-picker-place-modal-actions">
                            <button type="button" className="primary-button" id="groupPickerPlaceModalDone" onClick={() => setPopup(null)}>선택 완료</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

const NO_RESULTS = { status: "idle", items: [], message: "" };

// 그룹 만들기/수정. locked: 장소 상세 → 그룹 저장 → 새 그룹 만들기로 들어오면 그 장소 하나로 고정.
function GroupFormModal({ groups, editor, onSaved, mapRef }) {
    const { language, showToast, modal, closeModal } = useApp();
    const open = modal === "groupForm";
    const editing = editor?.group || null;
    const locked = editor?.locked || null;
    const [name, setName] = useState("");
    const [memo, setMemo] = useState("");
    const [selected, setSelected] = useState(new Map());
    const [results, setResults] = useState(NO_RESULTS);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        setName(editing?.groupName || "");
        setMemo(editing?.groupMemo || "");
        setResults(NO_RESULTS);
        const initial = editing ? editing.places.map(({ placeId, row }) => rowItem(placeId, row)) : [];
        setSelected(new Map(initial.map(item => [item.key, item])));
    }, [open, editing]);

    const toggle = useCallback(item => setSelected(prev => {
        const next = new Map(prev);
        if (next.has(item.key)) next.delete(item.key);
        else next.set(item.key, item);
        return next;
    }), []);

    const search = async query => {
        if (!query) return setResults(NO_RESULTS);
        setResults({ ...NO_RESULTS, status: "loading" });
        try {
            const center = mapRef.current?.getCenter()?.toJSON() || null;
            const found = await searchPlaces(query, center, language, ["id", "displayName", "formattedAddress", "primaryTypeDisplayName"], 10);
            setResults({
                status: "done", message: "",
                items: found.filter(p => p.id).map(p => ({
                    key: `google:${p.id}`, googlePlaceId: p.id, name: p.displayName || "장소",
                    category: p.primaryTypeDisplayName || "", address: p.formattedAddress || ""
                }))
            });
        } catch (error) {
            console.warn("그룹 장소 검색 실패:", error);
            setResults({ status: "error", items: [], message: "장소를 검색하지 못했습니다." });
        }
    };

    const submit = async event => {
        event.preventDefault();
        const groupName = name.trim();
        if (!groupName) return showToast("그룹 이름을 입력해 주세요.");
        setBusy(true);
        try {
            // 그룹을 먼저 저장한다. 장소 연결이 실패해도 그룹은 남는다 (예전과 같음).
            const created = await saveGroup(editing?.groupId, {
                groupName, groupMemo: memo.trim(), groupDate: editing?.groupDate || groupDateNow()
            });
            const groupId = editing?.groupId || Number(created?.groupId);
            if (!groupId) throw new Error("그룹은 요청됐지만 groupId를 받지 못했습니다.");
            try {
                const picked = locked ? [locked] : [...selected.values()];
                const ids = await Promise.all(picked.map(resolvePlaceId));
                // 불러오지 못한 기존 장소는 사용자가 지운 게 아니므로 그대로 둔다.
                const loaded = new Set(editing?.places.map(p => p.placeId) || []);
                const unresolved = (editing?.placeIds || []).filter(id => !loaded.has(id));
                await syncGroupPlaces(groupId, editing?.placeIds || [], [...new Set([...ids, ...unresolved])]);
                if (locked) savePlaceMemo(groupId, locked.row, ids[0], locked.memo);
            } catch (placeError) {
                console.error("그룹 장소 연결 실패:", placeError);
                showToast(editing ? "그룹은 수정됐지만 일부 장소 저장에 실패했습니다." : "그룹은 생성됐지만 일부 장소 저장에 실패했습니다.");
            }
            await onSaved(groupId);
            showToast(editing ? "그룹을 수정했습니다." : "새 그룹을 만들었습니다.");
        } catch (error) {
            console.error("그룹 저장 실패:", error);
            showToast(error?.message || "그룹 저장에 실패했습니다.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal name="groupForm" className={`group-form-modal${results.items.length ? " has-search-results" : ""}`} labelledBy="groupFormTitle">
            <div className="group-form-heading">
                <span className="group-eyebrow">GROUP EDITOR</span>
                <h2 id="groupFormTitle">{editing ? "그룹 수정" : "새 그룹 만들기"}</h2>
                <p>날짜와 장소를 묶어 나만의 여행 그룹을 만들어 보세요.</p>
            </div>
            <form id="groupForm" onSubmit={submit}>
                <label>
                    그룹 이름 <em>*</em>
                    <input type="text" id="groupName" maxLength={30} placeholder="예: 도쿄 여행 1일차" required value={name} onChange={event => setName(event.target.value)} />
                </label>
                <label>
                    그룹 메모
                    <textarea id="groupMemo" rows={3} maxLength={120} placeholder="일정이나 만날 장소를 적어보세요." value={memo} onChange={event => setMemo(event.target.value)}></textarea>
                </label>
                <fieldset className="group-place-fieldset">
                    <legend>장소 선택</legend>
                    <div className={`group-place-options${locked ? " group-place-options--single" : ""}`}>
                        {open && (locked ? (
                            <div className="group-create-selected-place">
                                <div className="group-create-place-hero">
                                    <span className={`group-create-place-icon category-${locked.preset.key}`}><i className={`ti ${locked.preset.icon}`}></i></span>
                                    <div className="group-create-place-copy">
                                        <span className="group-create-place-category">{locked.preset.detail || locked.preset.label}</span>
                                        <strong>{locked.name}</strong>
                                    </div>
                                </div>
                                <div className="group-create-place-details">
                                    <InfoGrid items={locked.info} itemClass="group-create-place-detail" iconWrap />
                                </div>
                            </div>
                        ) : (
                            <PlacePicker groups={groups || []} editing={editing} selected={selected} onToggle={toggle} results={results} onSearch={search} />
                        ))}
                    </div>
                </fieldset>
                <div className="group-form-actions">
                    <button type="button" className="secondary-button" onClick={closeModal}>취소</button>
                    <button type="submit" className="primary-button" disabled={busy}>저장</button>
                </div>
            </form>
        </Modal>
    );
}

// 장소 상세 → 그룹 저장: 1단계 장소 확인 + 메모, 2단계 그룹 선택.
function GroupSaveModal({ target, groups, reloadGroups, onCreateGroup, onSaved }) {
    const { showToast, modal, closeModal } = useApp();
    const open = modal === "groupSave";
    const [step, setStep] = useState("place");
    const [memo, setMemo] = useState("");
    const [groupId, setGroupId] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        setStep("place");
        setMemo("");
        setGroupId(null);
    }, [open, target]);

    const next = async () => {
        setStep("group");
        setLoadError("");
        try {
            const list = await reloadGroups();
            setGroupId(id => (list.some(g => g.groupId === id) ? id : list[0]?.groupId ?? null));
        } catch (error) {
            setLoadError(error.message);
        }
    };

    const confirm = async () => {
        if (!groupId || !target) return showToast("저장할 그룹을 선택해 주세요.");
        setBusy(true);
        try {
            const placeId = await resolvePlaceId(target);
            if (!(placeId > 0)) throw new Error("장소를 서버에 연결하지 못했습니다. 다시 시도해 주세요.");
            const already = groups?.find(g => g.groupId === groupId)?.placeIds.includes(placeId);
            if (!already) await addGroupPlace(groupId, placeId);
            savePlaceMemo(groupId, target.row, placeId, memo);
            await onSaved(groupId);
            showToast(already ? "이미 저장된 장소입니다. 메모를 업데이트했습니다." : "내 그룹에 장소를 저장했습니다.");
        } catch (error) {
            console.error("그룹 장소 저장 실패:", error);
            showToast(error?.message || "장소를 그룹에 저장하지 못했습니다.");
        } finally {
            setBusy(false);
        }
    };

    const mini = target && (
        <>
            <span className="group-save-mini-icon" data-category={target.preset.key}><i className={`ti ${target.preset.icon}`}></i></span>
            <div><small>{target.preset.label}</small><strong>{target.name}</strong></div>
        </>
    );

    return (
        <Modal name="groupSave" className="group-place-save-modal" labelledBy="groupPlaceSaveTitle">
            <section className={`group-save-step${step === "place" ? " active" : ""}`} hidden={step !== "place"}>
                <header className="group-save-heading">
                    <span className="group-eyebrow">SAVE TO GROUP</span>
                    <h2 id="groupPlaceSaveTitle">그룹에 장소 저장</h2>
                    <p>장소를 확인하고 메모를 남긴 뒤 저장할 내 그룹을 선택하세요.</p>
                </header>
                {target && (
                    <>
                        <article className="group-save-place-preview">
                            <div className="group-save-place-icon" data-category={target.preset.key} aria-hidden="true"><i className={`ti ${target.preset.icon}`}></i></div>
                            <div className="group-save-place-copy">
                                <span className="group-save-category">{target.preset.label}</span>
                                <h3>{target.name}</h3>
                                <div className="group-save-place-meta">
                                    {target.rating && <span><i className="ti ti-star-filled"></i>{target.rating}</span>}
                                    {target.reviews && <span>{target.reviews}</span>}
                                </div>
                            </div>
                        </article>
                        <div className="group-save-info-grid"><InfoGrid items={target.info} itemClass="group-save-info-item" /></div>
                    </>
                )}
                <label className="group-save-memo-field">
                    <span>메모</span>
                    <textarea maxLength={200} rows={4} placeholder="이 장소를 왜 저장하는지 간단히 적어두세요." value={memo} onChange={event => setMemo(event.target.value)}></textarea>
                    <small><span>{memo.length}</span>/200</small>
                </label>
                <div className="group-save-footer">
                    <button type="button" className="group-save-secondary" onClick={closeModal}>취소</button>
                    <button type="button" className="group-save-primary" onClick={next}>내 그룹에서 저장할 곳 선택 <i className="ti ti-arrow-right"></i></button>
                </div>
            </section>

            <section className={`group-save-step${step === "group" ? " active" : ""}`} hidden={step !== "group"}>
                <header className="group-save-heading group-save-heading-row">
                    <button type="button" className="group-save-back" aria-label="이전" onClick={() => setStep("place")}><i className="ti ti-arrow-left"></i></button>
                    <div>
                        <span className="group-eyebrow">MY GROUP</span>
                        <h2>내 그룹에 저장</h2>
                        <p>이 장소를 넣을 그룹 하나를 선택하세요.</p>
                    </div>
                </header>
                <div className="group-save-selected-place">{mini}</div>
                <div className="group-save-group-toolbar">
                    <strong>내 그룹</strong>
                    <button type="button" onClick={() => onCreateGroup({ ...target, memo })}><i className="ti ti-plus"></i> 새 그룹 만들기</button>
                </div>
                <div className="group-save-group-list">
                    {loadError ? (
                        <div className="group-save-empty"><i className="ti ti-alert-circle"></i><strong>그룹을 불러오지 못했습니다.</strong><p>{loadError}</p></div>
                    ) : !groups ? (
                        <div className="group-save-loading">그룹을 불러오는 중...</div>
                    ) : !groups.length ? (
                        <div className="group-save-empty"><i className="ti ti-users-group"></i><strong>아직 만든 그룹이 없어요.</strong><p>새 그룹을 만든 뒤 이 장소를 바로 추가할 수 있어요.</p></div>
                    ) : groups.map(group => (
                        <label key={group.groupId} className={`group-save-group-option${group.groupId === groupId ? " active" : ""}`}>
                            <input type="radio" name="groupSaveTarget" checked={group.groupId === groupId} onChange={() => setGroupId(group.groupId)} />
                            <span className="group-save-radio"><i className="ti ti-check"></i></span>
                            <span className="group-save-group-icon"><i className="ti ti-users-group"></i></span>
                            <span className="group-save-group-copy">
                                <strong>{group.groupName}</strong>
                                <small>{formatGroupDate(group.groupDate, "ko")} · {group.placeIds.length}곳</small>
                            </span>
                        </label>
                    ))}
                </div>
                <div className="group-save-footer">
                    <button type="button" className="group-save-secondary" onClick={() => setStep("place")}>이전</button>
                    <button type="button" className="group-save-primary" disabled={!groupId || busy} onClick={confirm}>
                        {busy ? <><span className="group-save-button-spinner"></span> 저장 중...</> : "선택한 그룹에 저장"}
                    </button>
                </div>
            </section>
        </Modal>
    );
}

// 공유받은 링크(/group/{id})를 내 그룹으로 복제한다. 비워 둔 칸은 서버가 원본 값을 쓴다.
function SharedGroupModal({ onSaved }) {
    const { showToast, modal } = useApp();
    const [form, setForm] = useState({ url: "", name: "", date: "", memo: "" });
    const set = key => event => setForm(prev => ({ ...prev, [key]: event.target.value }));

    useEffect(() => {
        if (modal === "sharedGroup") setForm({ url: "", name: "", date: "", memo: "" });
    }, [modal]);

    const submit = async event => {
        event.preventDefault();
        const id = sharedGroupId(form.url.trim());
        if (!id) return showToast("그룹 ID를 찾을 수 없습니다.");
        try {
            await cloneGroup(id, { groupDate: inputToGroupDate(form.date), groupMemo: form.memo.trim(), groupName: form.name.trim() });
            await onSaved(null);
            showToast("공유 그룹을 내 그룹으로 저장했습니다.");
        } catch (error) {
            showToast(error.message);
        }
    };

    return (
        <Modal name="sharedGroup" className="shared-group-modal" labelledBy="sharedGroupTitle">
            <span className="group-eyebrow">SHARED GROUP</span>
            <h2 id="sharedGroupTitle">공유받은 그룹 저장</h2>
            <p className="shared-group-description">전달받은 그룹 링크를 붙여넣으면 내 그룹으로 복사됩니다.</p>
            <form onSubmit={submit}>
                <label>공유 링크 <em>*</em><input type="url" placeholder="https://example.com/group/1" required value={form.url} onChange={set("url")} /></label>
                <label>새 그룹 이름<input type="text" maxLength={30} placeholder="비워두면 기존 이름 사용" value={form.name} onChange={set("name")} /></label>
                <label>새 날짜<input type="datetime-local" value={form.date} onChange={set("date")} /></label>
                <label>새 메모<textarea rows={3} maxLength={120} placeholder="비워두면 기존 메모 사용" value={form.memo} onChange={set("memo")}></textarea></label>
                <button type="submit" className="primary-button shared-group-submit">내 그룹으로 저장</button>
            </form>
        </Modal>
    );
}

function EmptyDetail({ title = "새 그룹을 만들어 보세요" }) {
    return (
        <div className="group-empty-state">
            <div className="group-empty-icon"><i className="ti ti-users-group"></i></div>
            <strong>{title}</strong>
            <p>날짜와 장소를 묶어서 여행 계획을 관리할 수 있어요.</p>
        </div>
    );
}

// 그룹 모달 4개(목록, 만들기/수정, 공유받은 그룹, 장소 → 그룹 저장)와 그 사이에서 공유하는 그룹 목록.
export default function GroupModals({ place, mapRef, onShowPlace }) {
    const { language, showToast, modal, openModal, closeModal } = useApp();
    const { user } = useAuth();
    const [groups, setGroups] = useState(null);
    const [error, setError] = useState("");
    const [selectedId, setSelectedId] = useState(null);
    const [editor, setEditor] = useState(null);
    const [saveTarget, setSaveTarget] = useState(null);

    const reloadGroups = useCallback(async () => {
        setError("");
        try {
            const list = await loadGroups();
            setGroups(list);
            setSelectedId(id => (list.some(g => g.groupId === id) ? id : list[0]?.groupId ?? null));
            return list;
        } catch (err) {
            setError(err.message);
            throw err;
        }
    }, []);

    // 그룹 목록을 열 때마다 서버에서 다시 받는다.
    useEffect(() => {
        if (modal === "group" && user) reloadGroups().catch(() => {});
    }, [modal, user, reloadGroups]);

    // 장소 → 그룹 저장 창을 열 때 지금 장소를 붙잡아 둔다.
    useEffect(() => {
        if (modal === "groupSave") setSaveTarget(placeView(place, language));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [modal]);

    // 저장 후에는 그룹 목록으로 돌아가 방금 그룹을 보여 준다.
    const afterSave = useCallback(async groupId => {
        openModal("group");
        await reloadGroups().catch(() => {});
        if (groupId) setSelectedId(groupId);
    }, [openModal, reloadGroups]);

    const openEditor = async group => {
        setEditor({ group, locked: null });
        openModal("groupForm");
        // 다른 그룹에서 가져오기용으로 최신 목록을 받는다.
        reloadGroups().catch(error => console.warn("그룹 선택용 기존 그룹 로드 실패:", error));
    };

    const share = async group => {
        try {
            await navigator.clipboard.writeText(await groupShareUrl(group.groupId));
            showToast("공유 링크를 복사했습니다.");
        } catch (err) {
            showToast(err.message);
        }
    };

    const remove = async group => {
        if (!window.confirm(`"${group.groupName}" 그룹을 삭제할까요?`)) return;
        try {
            await deleteGroup(group.groupId);
            await reloadGroups();
            showToast("그룹을 삭제했습니다.");
        } catch (err) {
            showToast(err.message);
        }
    };

    const showPlace = row => {
        closeModal();
        onShowPlace(row);
    };

    const group = groups?.find(g => g.groupId === selectedId);

    let list;
    if (!user) list = <div className="group-list-empty"><i className="ti ti-lock"></i><p>로그인 후 그룹을 사용할 수 있어요.</p></div>;
    else if (error) list = <div className="group-list-empty"><p>{error}</p></div>;
    else if (!groups) list = <div className="group-list-empty"><p>그룹을 불러오는 중...</p></div>;
    else if (!groups.length) list = <div className="group-list-empty"><i className="ti ti-users-group"></i><p>아직 만든 그룹이 없어요.</p></div>;
    else list = groups.map(item => (
        <button key={item.groupId} type="button" className={`group-list-item${item.groupId === selectedId ? " active" : ""}`} onClick={() => setSelectedId(item.groupId)}>
            <span className="group-list-icon"><i className="ti ti-users-group"></i></span>
            <span className="group-list-copy"><strong>{item.groupName}</strong><small>{formatGroupDate(item.groupDate, language)}</small></span>
            <span className="group-list-count" title={`저장된 장소 ${item.placeIds.length}곳`} aria-label={`저장된 장소 ${item.placeIds.length}곳`}>
                <i className="ti ti-map-pin"></i><span>{item.placeIds.length}</span>
            </span>
        </button>
    ));

    return (
        <>
            <Modal name="group" className="group-modal" labelledBy="groupModalTitle">
                <header className="group-modal-header">
                    <div>
                        <span className="group-eyebrow">CHEESE GROUP</span>
                        <h2 id="groupModalTitle">내 그룹</h2>
                        <p>여행 날짜별로 장소를 묶고 공유할 수 있어요.</p>
                    </div>
                    <div className="group-header-actions">
                        <button type="button" className="primary-button group-create-open" onClick={() => user ? openEditor(null) : openModal("login")}>
                            <i className="ti ti-plus"></i> 새 그룹
                        </button>
                    </div>
                </header>
                <div className="group-layout">
                    <aside className="group-list-panel">
                        <div className="group-panel-title"><strong>그룹 목록</strong><span>{groups?.length || 0}</span></div>
                        <div className="group-list">{list}</div>
                        <button type="button" className="group-share-save-open" onClick={() => user ? openModal("sharedGroup") : openModal("login")}>
                            <i className="ti ti-link"></i> 공유받은 그룹 저장
                        </button>
                    </aside>
                    <section className="group-detail-panel">
                        {!user ? <EmptyDetail title="로그인이 필요합니다" /> : !group ? <EmptyDetail /> : (
                            <>
                                <div className="group-detail-header">
                                    <div>
                                        <span className="group-detail-date"><i className="ti ti-calendar-event"></i>{formatGroupDate(group.groupDate, language)}</span>
                                        <h3>{group.groupName}</h3>
                                        <p>{group.groupMemo || "작성된 메모가 없습니다."}</p>
                                    </div>
                                    <div className="group-detail-actions">
                                        <button type="button" onClick={() => openEditor(group)}><i className="ti ti-edit"></i>수정</button>
                                        <button type="button" onClick={() => share(group)}><i className="ti ti-link"></i>공유</button>
                                        <button type="button" className="danger" onClick={() => remove(group)}><i className="ti ti-trash"></i>삭제</button>
                                    </div>
                                </div>
                                <div className="group-detail-meta">
                                    <span className="group-detail-meta-chip group-clone-count" title="다른 사용자가 공유 링크를 통해 이 그룹을 저장한 횟수">
                                        <i className="ti ti-download"></i> 공유 저장 {group.cloneCount}회
                                    </span>
                                </div>
                                <div className="group-place-summary"><strong>저장된 장소</strong><span>{group.places.length}곳</span></div>
                                <div className="group-place-list">
                                    {group.places.length ? group.places.map(({ placeId, row }) => {
                                        const preset = categoryPreset(row?.placeCategory);
                                        const memo = getPlaceMemo(group.groupId, row, placeId);
                                        return (
                                            <article key={placeId} className="group-place-card">
                                                <div className={`group-place-card-icon category-${preset.key}`} data-category={preset.key}><i className={`ti ${preset.icon}`}></i></div>
                                                <div>
                                                    <strong>{row?.placeName || `장소 #${placeId}`}</strong>
                                                    <span>{preset.label}</span>
                                                    {memo && <small className="group-place-card-memo"><i className="ti ti-note"></i>{memo}</small>}
                                                </div>
                                                <button type="button" data-group-place={placeId} onClick={() => showPlace(row)}>지도 보기</button>
                                            </article>
                                        );
                                    }) : <div className="group-place-empty"><i className="ti ti-map-pin-off"></i><p>저장된 장소가 없습니다.</p></div>}
                                </div>
                            </>
                        )}
                    </section>
                </div>
            </Modal>

            <GroupFormModal groups={groups} editor={editor} onSaved={afterSave} mapRef={mapRef} />
            <SharedGroupModal onSaved={afterSave} />
            <GroupSaveModal
                target={saveTarget}
                groups={groups}
                reloadGroups={reloadGroups}
                onSaved={afterSave}
                onCreateGroup={locked => {
                    setEditor({ group: null, locked });
                    openModal("groupForm");
                }}
            />
        </>
    );
}
