/*
 * Mobile Touch Controls HUD for rd-132211 (WASM-GC runtime)
 */

/**
 * Initializes the on-screen mobile controls overlay and touch-drag camera look.
 * @param {HTMLElement} container
 * @param {HTMLCanvasElement} canvasEl
 * @param {Object} callbacks
 * @return {function()} cleanup function
 */
function initMobileControls(container, canvasEl, callbacks) {
	const LOOK_SENSITIVITY = 1.75;
	const ACTION_REPEAT_MS = 220;

	const styleEl = document.createElement("style");
	styleEl.textContent =
		"._rd_mobile_hud{position:absolute;inset:0;z-index:20;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none;font-family:monospace,sans-serif;}"
		+ "._rd_crosshair{position:absolute;left:50%;top:50%;width:20px;height:20px;transform:translate(-50%,-50%);pointer-events:none;}"
		+ "._rd_crosshair:before,._rd_crosshair:after{content:'';position:absolute;background:rgba(255,255,255,0.92);box-shadow:0 0 2px rgba(0,0,0,0.85);}"
		+ "._rd_crosshair:before{left:9px;top:2px;width:2px;height:16px;}"
		+ "._rd_crosshair:after{left:2px;top:9px;width:16px;height:2px;}"
		+ "._rd_dpad{position:absolute;left:calc(16px + env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));width:clamp(132px,30vmin,186px);height:clamp(132px,30vmin,186px);pointer-events:auto;touch-action:none;display:grid;grid-template-columns:1fr 1fr 1fr;grid-template-rows:1fr 1fr 1fr;gap:4px;}"
		+ "._rd_dpad_btn{display:flex;align-items:center;justify-content:center;background:rgba(20,20,24,0.48);border:2px solid rgba(255,255,255,0.34);border-radius:8px;color:rgba(255,255,255,0.9);font-size:clamp(16px,4vmin,24px);font-weight:bold;box-shadow:inset 0 1px 0 rgba(255,255,255,0.22),0 2px 6px rgba(0,0,0,0.35);pointer-events:none;transition:background 0.05s,transform 0.05s;}"
		+ "._rd_dpad_btn._active{background:rgba(255,255,255,0.36);border-color:rgba(255,255,255,0.85);transform:scale(0.95);}"
		+ "._rd_dpad_center{border-radius:8px;background:rgba(20,20,24,0.25);border:2px solid rgba(255,255,255,0.16);pointer-events:none;}"
		+ "._rd_actions{position:absolute;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;align-items:flex-end;gap:10px;pointer-events:none;}"
		+ "._rd_action_row{display:flex;align-items:center;gap:10px;pointer-events:none;}"
		+ "._rd_btn{pointer-events:auto;touch-action:none;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:14px;background:rgba(20,20,24,0.52);border:2px solid rgba(255,255,255,0.36);color:#fff;font-weight:bold;letter-spacing:0.5px;text-shadow:0 1px 2px rgba(0,0,0,0.85);box-shadow:inset 0 1px 0 rgba(255,255,255,0.24),0 3px 8px rgba(0,0,0,0.4);transition:background 0.05s,transform 0.05s;cursor:pointer;}"
		+ "._rd_btn._active{background:rgba(255,255,255,0.38);border-color:#fff;transform:scale(0.94);}"
		+ "._rd_btn_act{width:clamp(64px,15vmin,86px);height:clamp(54px,12.5vmin,72px);font-size:clamp(11px,2.5vmin,14px);}"
		+ "._rd_btn_break{border-color:rgba(255,110,110,0.68);background:rgba(90,22,22,0.52);}"
		+ "._rd_btn_break._active{background:rgba(235,75,75,0.65);border-color:#ffcccc;}"
		+ "._rd_btn_place{border-color:rgba(110,235,140,0.68);background:rgba(20,76,36,0.52);}"
		+ "._rd_btn_place._active{background:rgba(68,200,104,0.65);border-color:#ccffda;}"
		+ "._rd_btn_jump{width:clamp(76px,18vmin,104px);height:clamp(60px,14vmin,82px);border-radius:18px;font-size:clamp(12px,2.8vmin,15px);border-color:rgba(140,205,255,0.68);background:rgba(22,56,88,0.52);}"
		+ "._rd_btn_jump._active{background:rgba(80,165,245,0.65);border-color:#d8f0ff;}"
		+ "._rd_topbar{position:absolute;top:calc(10px + env(safe-area-inset-top,0px));right:calc(12px + env(safe-area-inset-right,0px));display:flex;gap:6px;pointer-events:none;}"
		+ "._rd_top_btn{pointer-events:auto;touch-action:none;padding:7px 11px;border-radius:8px;background:rgba(20,20,24,0.54);border:1.5px solid rgba(255,255,255,0.34);color:#fff;font-size:clamp(10px,2.2vmin,12px);font-weight:bold;letter-spacing:0.4px;text-shadow:0 1px 2px rgba(0,0,0,0.85);cursor:pointer;}"
		+ "._rd_top_btn._active,._rd_top_btn._confirm{background:rgba(220,70,55,0.72);border-color:#ffccc6;}"
		+ "._rd_toast{position:absolute;top:calc(50px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);padding:6px 14px;border-radius:8px;background:rgba(0,0,0,0.72);border:1px solid rgba(255,255,255,0.3);color:#fff;font-size:13px;font-weight:bold;opacity:0;transition:opacity 0.2s;pointer-events:none;}"
		+ "._rd_toast._show{opacity:1;}";
	container.appendChild(styleEl);

	const hud = document.createElement("div");
	hud.className = "_rd_mobile_hud";

	// Crosshair
	const crosshair = document.createElement("div");
	crosshair.className = "_rd_crosshair";
	hud.appendChild(crosshair);

	// Toast
	const toastEl = document.createElement("div");
	toastEl.className = "_rd_toast";
	hud.appendChild(toastEl);
	var toastTimer = -1;
	/**
	 * @param {string} msg
	 */
	function showToast(msg) {
		toastEl.textContent = msg;
		toastEl.classList.add("_show");
		if(toastTimer !== -1) window.clearTimeout(toastTimer);
		toastTimer = window.setTimeout(function() {
			toastEl.classList.remove("_show");
			toastTimer = -1;
		}, 1400);
	}

	// Top Utility Bar
	const topBar = document.createElement("div");
	topBar.className = "_rd_topbar";

	/**
	 * @param {string} label
	 * @return {HTMLElement}
	 */
	function makeTopBtn(label) {
		const el = /** @type {HTMLElement} */ (document.createElement("div"));
		el.className = "_rd_top_btn";
		el.textContent = label;
		topBar.appendChild(el);
		return el;
	}

	const saveBtn = makeTopBtn("SAVE");
	const spawnBtn = makeTopBtn("SPAWN");
	const resetBtn = makeTopBtn("RESET");
	const fsBtn = callbacks["supportsFullscreen"]() ? makeTopBtn("FULL") : null;
	hud.appendChild(topBar);

	// Bottom-Left D-Pad
	const dpad = document.createElement("div");
	dpad.className = "_rd_dpad";

	/**
	 * @param {string} text
	 * @param {number} col
	 * @param {number} row
	 * @return {HTMLElement}
	 */
	function makeDpadCell(text, col, row) {
		const el = /** @type {HTMLElement} */ (document.createElement("div"));
		el.className = text ? "_rd_dpad_btn" : "_rd_dpad_center";
		el.style.gridColumn = "" + col;
		el.style.gridRow = "" + row;
		if(text) el.textContent = text;
		dpad.appendChild(el);
		return el;
	}

	const btnUp = makeDpadCell("\u25B2", 2, 1);
	const btnLeft = makeDpadCell("\u25C0", 1, 2);
	makeDpadCell("", 2, 2);
	const btnRight = makeDpadCell("\u25B6", 3, 2);
	const btnDown = makeDpadCell("\u25BC", 2, 3);
	hud.appendChild(dpad);

	// Bottom-Right Action Cluster
	const actions = document.createElement("div");
	actions.className = "_rd_actions";

	const topRow = document.createElement("div");
	topRow.className = "_rd_action_row";

	const breakBtn = /** @type {HTMLElement} */ (document.createElement("div"));
	breakBtn.className = "_rd_btn _rd_btn_act _rd_btn_break";
	breakBtn.textContent = "BREAK";
	topRow.appendChild(breakBtn);

	const placeBtn = /** @type {HTMLElement} */ (document.createElement("div"));
	placeBtn.className = "_rd_btn _rd_btn_act _rd_btn_place";
	placeBtn.textContent = "PLACE";
	topRow.appendChild(placeBtn);

	const bottomRow = document.createElement("div");
	bottomRow.className = "_rd_action_row";

	const jumpBtn = /** @type {HTMLElement} */ (document.createElement("div"));
	jumpBtn.className = "_rd_btn _rd_btn_jump";
	jumpBtn.textContent = "\u21EA JUMP";
	bottomRow.appendChild(jumpBtn);

	actions.appendChild(topRow);
	actions.appendChild(bottomRow);
	hud.appendChild(actions);

	container.appendChild(hud);

	// --- Key & Mouse state helpers ---
	var lastTouchTimestamp = 0;

	/** @type {Object<string, boolean>} */
	const heldKeys = {
		"KeyW": false,
		"KeyS": false,
		"KeyA": false,
		"KeyD": false,
		"Space": false
	};

	/**
	 * @param {string} code
	 * @param {string} keyName
	 * @param {number} legacyCode
	 * @param {boolean} down
	 */
	function setHeldKey(code, keyName, legacyCode, down) {
		if(heldKeys[code] === down) return;
		heldKeys[code] = down;
		callbacks["setKey"](code, keyName, legacyCode, down);
	}

	/**
	 * @param {string} code
	 * @param {string} keyName
	 * @param {number} legacyCode
	 */
	function tapKey(code, keyName, legacyCode) {
		callbacks["setKey"](code, keyName, legacyCode, true);
		callbacks["setKey"](code, keyName, legacyCode, false);
	}

	/**
	 * @param {number} browserButton 0 = left (place), 2 = right (break)
	 */
	function pulseMouseButton(browserButton) {
		callbacks["mouseButton"](browserButton, true);
		callbacks["mouseButton"](browserButton, false);
	}

	// --- D-Pad multi-touch + mouse drag ---
	var dpadTouchId = null;
	var dpadMouseActive = false;

	/**
	 * @param {number} clientX
	 * @param {number} clientY
	 */
	function updateDpadFromPoint(clientX, clientY) {
		const rect = dpad.getBoundingClientRect();
		const cx = rect.left + rect.width * 0.5;
		const cy = rect.top + rect.height * 0.5;
		const nx = (clientX - cx) / (rect.width * 0.5);
		const ny = (clientY - cy) / (rect.height * 0.5);
		const dead = 0.22;
		const up = ny < -dead;
		const down = ny > dead;
		const left = nx < -dead;
		const right = nx > dead;
		setHeldKey("KeyW", "w", 87, up);
		setHeldKey("KeyS", "s", 83, down);
		setHeldKey("KeyA", "a", 65, left);
		setHeldKey("KeyD", "d", 68, right);
		btnUp.classList.toggle("_active", up);
		btnDown.classList.toggle("_active", down);
		btnLeft.classList.toggle("_active", left);
		btnRight.classList.toggle("_active", right);
	}

	function releaseDpad() {
		dpadTouchId = null;
		dpadMouseActive = false;
		setHeldKey("KeyW", "w", 87, false);
		setHeldKey("KeyS", "s", 83, false);
		setHeldKey("KeyA", "a", 65, false);
		setHeldKey("KeyD", "d", 68, false);
		btnUp.classList.remove("_active");
		btnDown.classList.remove("_active");
		btnLeft.classList.remove("_active");
		btnRight.classList.remove("_active");
	}

	dpad.addEventListener("touchstart", function(/** Event */ e) {
		const evt = /** @type {TouchEvent} */ (e);
		evt.preventDefault();
		evt.stopPropagation();
		lastTouchTimestamp = performance.now();
		if(dpadTouchId === null && evt.changedTouches.length > 0) {
			const t = evt.changedTouches[0];
			dpadTouchId = t.identifier;
			updateDpadFromPoint(t.clientX, t.clientY);
		}
	}, { "passive": false });

	dpad.addEventListener("touchmove", function(/** Event */ e) {
		const evt = /** @type {TouchEvent} */ (e);
		evt.preventDefault();
		evt.stopPropagation();
		lastTouchTimestamp = performance.now();
		if(dpadTouchId === null) return;
		for(var i = 0; i < evt.changedTouches.length; ++i) {
			const t = evt.changedTouches[i];
			if(t.identifier === dpadTouchId) {
				updateDpadFromPoint(t.clientX, t.clientY);
				break;
			}
		}
	}, { "passive": false });

	function onDpadTouchEnd(/** Event */ e) {
		const evt = /** @type {TouchEvent} */ (e);
		evt.preventDefault();
		evt.stopPropagation();
		lastTouchTimestamp = performance.now();
		if(dpadTouchId === null) return;
		for(var i = 0; i < evt.changedTouches.length; ++i) {
			if(evt.changedTouches[i].identifier === dpadTouchId) {
				releaseDpad();
				break;
			}
		}
	}
	dpad.addEventListener("touchend", onDpadTouchEnd, { "passive": false });
	dpad.addEventListener("touchcancel", onDpadTouchEnd, { "passive": false });

	dpad.addEventListener("mousedown", function(/** Event */ e) {
		const evt = /** @type {MouseEvent} */ (e);
		if(performance.now() - lastTouchTimestamp < 500) return;
		evt.preventDefault();
		evt.stopPropagation();
		dpadMouseActive = true;
		updateDpadFromPoint(evt.clientX, evt.clientY);
	});

	// --- Hold button helper (Jump, Place, Break) ---
	/** @type {Array<function()>} */
	const releaseHandlers = [];

	/**
	 * @param {HTMLElement} el
	 * @param {function()} onStart
	 * @param {function()} onEnd
	 */
	function bindHoldButton(el, onStart, onEnd) {
		/** @type {Array<number>} */
		const activeTouches = [];
		var mouseDown = false;
		var isPressed = false;

		function updateState() {
			const shouldPress = activeTouches.length > 0 || mouseDown;
			if(shouldPress && !isPressed) {
				isPressed = true;
				el.classList.add("_active");
				onStart();
			}else if(!shouldPress && isPressed) {
				isPressed = false;
				el.classList.remove("_active");
				onEnd();
			}
		}

		function forceRelease() {
			activeTouches.length = 0;
			mouseDown = false;
			updateState();
		}
		releaseHandlers.push(forceRelease);

		el.addEventListener("touchstart", function(/** Event */ e) {
			const evt = /** @type {TouchEvent} */ (e);
			evt.preventDefault();
			evt.stopPropagation();
			lastTouchTimestamp = performance.now();
			for(var i = 0; i < evt.changedTouches.length; ++i) {
				const id = evt.changedTouches[i].identifier;
				if(activeTouches.indexOf(id) === -1) activeTouches.push(id);
			}
			updateState();
		}, { "passive": false });

		function onTouchEnd(/** Event */ e) {
			const evt = /** @type {TouchEvent} */ (e);
			evt.preventDefault();
			evt.stopPropagation();
			lastTouchTimestamp = performance.now();
			for(var i = 0; i < evt.changedTouches.length; ++i) {
				const idx = activeTouches.indexOf(evt.changedTouches[i].identifier);
				if(idx !== -1) activeTouches.splice(idx, 1);
			}
			updateState();
		}
		el.addEventListener("touchend", onTouchEnd, { "passive": false });
		el.addEventListener("touchcancel", onTouchEnd, { "passive": false });

		el.addEventListener("mousedown", function(/** Event */ e) {
			const evt = /** @type {MouseEvent} */ (e);
			if(performance.now() - lastTouchTimestamp < 500) return;
			evt.preventDefault();
			evt.stopPropagation();
			mouseDown = true;
			updateState();
		});

		el.addEventListener("mouseup", function(/** Event */ e) {
			const evt = /** @type {MouseEvent} */ (e);
			if(performance.now() - lastTouchTimestamp < 500) return;
			evt.preventDefault();
			evt.stopPropagation();
			mouseDown = false;
			updateState();
		});

		el.addEventListener("mouseleave", function() {
			if(mouseDown) {
				mouseDown = false;
				updateState();
			}
		});
	}

	// Jump
	bindHoldButton(jumpBtn, function() {
		setHeldKey("Space", " ", 32, true);
	}, function() {
		setHeldKey("Space", " ", 32, false);
	});

	// Place (browser button 0 -> LWJGL button 0 -> place block in rd-132211)
	var placeTimer = -1;
	bindHoldButton(placeBtn, function() {
		pulseMouseButton(0);
		if(placeTimer !== -1) window.clearInterval(placeTimer);
		placeTimer = window.setInterval(function() {
			pulseMouseButton(0);
		}, ACTION_REPEAT_MS);
	}, function() {
		if(placeTimer !== -1) {
			window.clearInterval(placeTimer);
			placeTimer = -1;
		}
	});

	// Break (browser button 2 -> LWJGL button 1 -> break block in rd-132211)
	var breakTimer = -1;
	bindHoldButton(breakBtn, function() {
		pulseMouseButton(2);
		if(breakTimer !== -1) window.clearInterval(breakTimer);
		breakTimer = window.setInterval(function() {
			pulseMouseButton(2);
		}, ACTION_REPEAT_MS);
	}, function() {
		if(breakTimer !== -1) {
			window.clearInterval(breakTimer);
			breakTimer = -1;
		}
	});

	// --- Top utility buttons ---
	/**
	 * @param {HTMLElement} el
	 * @param {function()} onTap
	 */
	function bindTapButton(el, onTap) {
		el.addEventListener("touchstart", function(/** Event */ e) {
			const evt = /** @type {TouchEvent} */ (e);
			evt.preventDefault();
			evt.stopPropagation();
			lastTouchTimestamp = performance.now();
			el.classList.add("_active");
		}, { "passive": false });
		el.addEventListener("touchend", function(/** Event */ e) {
			const evt = /** @type {TouchEvent} */ (e);
			evt.preventDefault();
			evt.stopPropagation();
			lastTouchTimestamp = performance.now();
			el.classList.remove("_active");
			onTap();
		}, { "passive": false });
		el.addEventListener("touchcancel", function() {
			el.classList.remove("_active");
		});
		el.addEventListener("mousedown", function(/** Event */ e) {
			const evt = /** @type {MouseEvent} */ (e);
			if(performance.now() - lastTouchTimestamp < 500) return;
			evt.preventDefault();
			evt.stopPropagation();
			el.classList.add("_active");
		});
		el.addEventListener("mouseup", function(/** Event */ e) {
			const evt = /** @type {MouseEvent} */ (e);
			if(performance.now() - lastTouchTimestamp < 500) return;
			evt.preventDefault();
			evt.stopPropagation();
			el.classList.remove("_active");
			onTap();
		});
		el.addEventListener("mouseleave", function() {
			el.classList.remove("_active");
		});
	}

	bindTapButton(saveBtn, function() {
		tapKey("Enter", "Enter", 13);
		showToast("World Saved");
	});

	bindTapButton(spawnBtn, function() {
		tapKey("KeyR", "r", 82);
		showToast("Respawned");
	});

	var resetArmed = false;
	var resetArmTimer = -1;
	bindTapButton(resetBtn, function() {
		if(!resetArmed) {
			resetArmed = true;
			resetBtn.textContent = "CONFIRM?";
			resetBtn.classList.add("_confirm");
			if(resetArmTimer !== -1) window.clearTimeout(resetArmTimer);
			resetArmTimer = window.setTimeout(function() {
				resetArmed = false;
				resetBtn.textContent = "RESET";
				resetBtn.classList.remove("_confirm");
				resetArmTimer = -1;
			}, 3000);
		}else {
			resetArmed = false;
			if(resetArmTimer !== -1) {
				window.clearTimeout(resetArmTimer);
				resetArmTimer = -1;
			}
			resetBtn.textContent = "RESET";
			resetBtn.classList.remove("_confirm");
			tapKey("Backspace", "Backspace", 8);
			showToast("World Reset");
		}
	});

	if(fsBtn) {
		bindTapButton(fsBtn, function() {
			callbacks["toggleFullscreen"]();
		});
	}

	// --- Touch-drag & mouse-drag camera look on canvas ---
	var lookTouchId = null;
	var lookLastX = 0;
	var lookLastY = 0;
	var lookMouseActive = false;

	function onCanvasTouchStart(/** Event */ e) {
		const evt = /** @type {TouchEvent} */ (e);
		evt.preventDefault();
		evt.stopPropagation();
		lastTouchTimestamp = performance.now();
		if(lookTouchId === null && evt.changedTouches.length > 0) {
			const t = evt.changedTouches[0];
			lookTouchId = t.identifier;
			lookLastX = t.clientX;
			lookLastY = t.clientY;
		}
	}

	function onCanvasTouchMove(/** Event */ e) {
		const evt = /** @type {TouchEvent} */ (e);
		evt.preventDefault();
		evt.stopPropagation();
		lastTouchTimestamp = performance.now();
		if(lookTouchId === null) return;
		for(var i = 0; i < evt.changedTouches.length; ++i) {
			const t = evt.changedTouches[i];
			if(t.identifier === lookTouchId) {
				const dx = t.clientX - lookLastX;
				const dy = t.clientY - lookLastY;
				lookLastX = t.clientX;
				lookLastY = t.clientY;
				if(dx !== 0 || dy !== 0) {
					callbacks["lookDelta"](dx * LOOK_SENSITIVITY, dy * LOOK_SENSITIVITY);
				}
				break;
			}
		}
	}

	function onCanvasTouchEnd(/** Event */ e) {
		const evt = /** @type {TouchEvent} */ (e);
		evt.preventDefault();
		evt.stopPropagation();
		lastTouchTimestamp = performance.now();
		if(lookTouchId === null) return;
		for(var i = 0; i < evt.changedTouches.length; ++i) {
			if(evt.changedTouches[i].identifier === lookTouchId) {
				lookTouchId = null;
				break;
			}
		}
	}

	function onCanvasMouseDown(/** Event */ e) {
		const evt = /** @type {MouseEvent} */ (e);
		if(performance.now() - lastTouchTimestamp < 500) return;
		evt.preventDefault();
		evt.stopPropagation();
		if(evt.button === 0) {
			lookMouseActive = true;
			lookLastX = evt.clientX;
			lookLastY = evt.clientY;
		}
	}

	function onWindowMouseMove(/** Event */ e) {
		const evt = /** @type {MouseEvent} */ (e);
		if(performance.now() - lastTouchTimestamp < 500) return;
		if(dpadMouseActive) {
			evt.preventDefault();
			updateDpadFromPoint(evt.clientX, evt.clientY);
		}
		if(lookMouseActive) {
			evt.preventDefault();
			const dx = evt.clientX - lookLastX;
			const dy = evt.clientY - lookLastY;
			lookLastX = evt.clientX;
			lookLastY = evt.clientY;
			if(dx !== 0 || dy !== 0) {
				callbacks["lookDelta"](dx * LOOK_SENSITIVITY, dy * LOOK_SENSITIVITY);
			}
		}
	}

	function onWindowMouseUp() {
		if(dpadMouseActive) releaseDpad();
		lookMouseActive = false;
	}

	function releaseAllInputs() {
		releaseDpad();
		lookTouchId = null;
		lookMouseActive = false;
		for(var i = 0; i < releaseHandlers.length; ++i) {
			releaseHandlers[i]();
		}
	}

	function onVisibilityChange() {
		if(document.hidden) {
			releaseAllInputs();
		}
	}

	canvasEl.addEventListener("touchstart", onCanvasTouchStart, { "passive": false });
	canvasEl.addEventListener("touchmove", onCanvasTouchMove, { "passive": false });
	canvasEl.addEventListener("touchend", onCanvasTouchEnd, { "passive": false });
	canvasEl.addEventListener("touchcancel", onCanvasTouchEnd, { "passive": false });
	canvasEl.addEventListener("mousedown", onCanvasMouseDown);
	window.addEventListener("mousemove", onWindowMouseMove);
	window.addEventListener("mouseup", onWindowMouseUp);
	window.addEventListener("blur", releaseAllInputs);
	document.addEventListener("visibilitychange", onVisibilityChange);

	return function() {
		releaseAllInputs();
		if(toastTimer !== -1) window.clearTimeout(toastTimer);
		if(resetArmTimer !== -1) window.clearTimeout(resetArmTimer);
		canvasEl.removeEventListener("touchstart", onCanvasTouchStart);
		canvasEl.removeEventListener("touchmove", onCanvasTouchMove);
		canvasEl.removeEventListener("touchend", onCanvasTouchEnd);
		canvasEl.removeEventListener("touchcancel", onCanvasTouchEnd);
		canvasEl.removeEventListener("mousedown", onCanvasMouseDown);
		window.removeEventListener("mousemove", onWindowMouseMove);
		window.removeEventListener("mouseup", onWindowMouseUp);
		window.removeEventListener("blur", releaseAllInputs);
		document.removeEventListener("visibilitychange", onVisibilityChange);
		if(hud.parentNode) hud.parentNode.removeChild(hud);
		if(styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
	};
}
