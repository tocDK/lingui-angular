import * as i0 from "@angular/core";
import { Directive, ElementRef, Injectable, InjectionToken, Injector, Pipe, TransferState, computed, effect, inject, input, makeEnvironmentProviders, makeStateKey, runInInjectionContext, signal } from "@angular/core";
import { formats, setupI18n } from "@lingui/core";
import { compileMessage } from "@lingui/message-utils/compileMessage";
import { generateMessageId } from "@lingui/message-utils/generateMessageId";
var LinguiUnknownLocaleError = class extends Error {
	locale;
	name = "LinguiUnknownLocaleError";
	constructor(locale) {
		super(`Unknown locale: "${locale}"`);
		this.locale = locale;
	}
};
function lookupBareString(i18n, message, values, context) {
	const hash = generateMessageId(message, context ?? "");
	if (hash in i18n.messages) return i18n._(hash, values, { message });
	if (message in i18n.messages) return i18n._(message, values, { message });
	return i18n._(hash, values, { message: compileMessage(message) });
}
function lookupDescriptor(i18n, descriptor) {
	if (typeof descriptor === "string") return lookupBareString(i18n, descriptor);
	if (descriptor.id) return i18n._(descriptor);
	if (descriptor.message) return lookupBareString(i18n, descriptor.message, descriptor.values);
	return i18n._(descriptor);
}
function serializeCatalog(i18n, state, key) {
	const stateKey = makeStateKey(key);
	state.set(stateKey, {
		locale: i18n.locale,
		messages: i18n.messages
	});
}
function hydrateCatalog(i18n, state, key) {
	const stateKey = makeStateKey(key);
	if (!state.hasKey(stateKey)) return false;
	const payload = state.get(stateKey, null);
	if (!payload) return false;
	i18n.load(payload.locale, payload.messages);
	i18n.activate(payload.locale);
	return true;
}
const DEFAULT_SSR_TRANSFER_KEY = "lingui-catalog";
const LINGUI_SSR_KEY = new InjectionToken("LINGUI_SSR_KEY", { factory: () => DEFAULT_SSR_TRANSFER_KEY });
const LINGUI_CONFIG = new InjectionToken("LINGUI_CONFIG");
var LinguiService = class LinguiService {
	config = inject(LINGUI_CONFIG);
	transferState = inject(TransferState, { optional: true });
	ssrKey = inject(LINGUI_SSR_KEY);
	_locale = signal(this.config.sourceLocale, ...ngDevMode ? [{ debugName: "_locale" }] : /* istanbul ignore next */ []);
	_loading = signal(false, ...ngDevMode ? [{ debugName: "_loading" }] : /* istanbul ignore next */ []);
	loaded = /* @__PURE__ */ new Set();
	_inflight = null;
	locale = this._locale.asReadonly();
	loading = this._loading.asReadonly();
	sourceLocale = this.config.sourceLocale;
	locales = [...this.config.locales];
	i18n = setupI18n({ locale: this.config.sourceLocale });
	constructor() {
		if (!this.config.locales.includes(this.config.sourceLocale)) throw new Error(`[LinguiService] sourceLocale "${this.config.sourceLocale}" must be in locales[] (got [${this.config.locales.join(", ")}])`);
		const key = this.config.ssrTransferKey ?? this.ssrKey;
		if (this.transferState && hydrateCatalog(this.i18n, this.transferState, key)) {
			this._locale.set(this.i18n.locale);
			this.loaded.add(this.i18n.locale);
			return;
		}
		let detected = null;
		try {
			detected = this.config.detectLocale?.() ?? null;
		} catch (err) {
			console.warn("[LinguiService] detectLocale() threw synchronously:", err);
		}
		if (detected && detected !== this.sourceLocale) this.activate(detected).catch((err) => {
			console.warn("[LinguiService] Auto-detect locale failed:", detected, err);
		});
		else this.i18n.activate(this.sourceLocale);
	}
	async activate(locale) {
		const resolved = this.resolveLocale(locale);
		if (resolved === null) throw new LinguiUnknownLocaleError(locale);
		this._inflight = resolved;
		this._loading.set(true);
		try {
			if (!this.loaded.has(resolved)) {
				const catalog = await this.config.loader(resolved);
				if (this._inflight !== resolved) return this._locale();
				this.i18n.load(resolved, catalog.messages);
				this.loaded.add(resolved);
			}
			if (this._inflight !== resolved) return this._locale();
			this.i18n.activate(resolved);
			this._locale.set(resolved);
			return resolved;
		} finally {
			if (this._inflight === resolved) {
				this._loading.set(false);
				this._inflight = null;
			}
		}
	}
	t(descriptor) {
		return lookupDescriptor(this.i18n, descriptor);
	}
	t$(descriptor) {
		return computed(() => {
			this._locale();
			return this.t(descriptor);
		});
	}
	resolveLocale(locale) {
		if (this.locales.includes(locale)) return locale;
		const fallback = this.config.fallbackLocales?.[locale];
		if (fallback && this.locales.includes(fallback)) return fallback;
		const def = this.config.fallbackLocales?.["default"];
		if (def && this.locales.includes(def)) return def;
		return null;
	}
	static ɵfac = i0.ɵɵngDeclareFactory({
		minVersion: "12.0.0",
		version: "22.3.4",
		ngImport: i0,
		type: LinguiService,
		deps: [],
		target: i0.ɵɵFactoryTarget.Injectable
	});
	static ɵprov = i0.ɵɵngDeclareInjectable({
		minVersion: "12.0.0",
		version: "22.3.4",
		ngImport: i0,
		type: LinguiService
	});
};
i0.ɵɵngDeclareClassMetadata({
	minVersion: "12.0.0",
	version: "22.3.4",
	ngImport: i0,
	type: LinguiService,
	decorators: [{ type: Injectable }],
	ctorParameters: () => []
});
function provideLingui(config) {
	return makeEnvironmentProviders([{
		provide: LINGUI_CONFIG,
		useValue: config
	}, LinguiService]);
}
var TPipe = class TPipe {
	lingui = inject(LinguiService);
	transform(message, options) {
		this.lingui.locale();
		if (!options) return lookupBareString(this.lingui.i18n, message);
		const { $context, $id, ...values } = options;
		if ($id) return this.lingui.i18n._($id, values, { message });
		return lookupBareString(this.lingui.i18n, message, values, $context);
	}
	static ɵfac = i0.ɵɵngDeclareFactory({
		minVersion: "12.0.0",
		version: "22.3.4",
		ngImport: i0,
		type: TPipe,
		deps: [],
		target: i0.ɵɵFactoryTarget.Pipe
	});
	static ɵpipe = i0.ɵɵngDeclarePipe({
		minVersion: "14.0.0",
		version: "22.3.4",
		ngImport: i0,
		type: TPipe,
		isStandalone: true,
		name: "t",
		pure: false
	});
};
i0.ɵɵngDeclareClassMetadata({
	minVersion: "12.0.0",
	version: "22.3.4",
	ngImport: i0,
	type: TPipe,
	decorators: [{
		type: Pipe,
		args: [{
			name: "t",
			standalone: true,
			pure: false
		}]
	}]
});
var TPluralPipe = class TPluralPipe {
	lingui = inject(LinguiService, { optional: true });
	transform(count, rules) {
		if (!rules || typeof rules.other !== "string") throw new TypeError("tPlural requires an \"other\" rule.");
		const locale = this.lingui?.locale() ?? "en";
		return formats.plural([locale], false, count, rules).replace(/#/g, String(count));
	}
	static ɵfac = i0.ɵɵngDeclareFactory({
		minVersion: "12.0.0",
		version: "22.3.4",
		ngImport: i0,
		type: TPluralPipe,
		deps: [],
		target: i0.ɵɵFactoryTarget.Pipe
	});
	static ɵpipe = i0.ɵɵngDeclarePipe({
		minVersion: "14.0.0",
		version: "22.3.4",
		ngImport: i0,
		type: TPluralPipe,
		isStandalone: true,
		name: "tPlural",
		pure: false
	});
};
i0.ɵɵngDeclareClassMetadata({
	minVersion: "12.0.0",
	version: "22.3.4",
	ngImport: i0,
	type: TPluralPipe,
	decorators: [{
		type: Pipe,
		args: [{
			name: "tPlural",
			standalone: true,
			pure: false
		}]
	}]
});
var TSelectPipe = class TSelectPipe {
	lingui = inject(LinguiService, { optional: true });
	transform(value, rules) {
		if (!rules || typeof rules.other !== "string") throw new TypeError("tSelect requires an \"other\" rule.");
		this.lingui?.locale();
		return (Object.prototype.hasOwnProperty.call(rules, value) ? rules[value] : void 0) ?? rules.other;
	}
	static ɵfac = i0.ɵɵngDeclareFactory({
		minVersion: "12.0.0",
		version: "22.3.4",
		ngImport: i0,
		type: TSelectPipe,
		deps: [],
		target: i0.ɵɵFactoryTarget.Pipe
	});
	static ɵpipe = i0.ɵɵngDeclarePipe({
		minVersion: "14.0.0",
		version: "22.3.4",
		ngImport: i0,
		type: TSelectPipe,
		isStandalone: true,
		name: "tSelect",
		pure: false
	});
};
i0.ɵɵngDeclareClassMetadata({
	minVersion: "12.0.0",
	version: "22.3.4",
	ngImport: i0,
	type: TSelectPipe,
	decorators: [{
		type: Pipe,
		args: [{
			name: "tSelect",
			standalone: true,
			pure: false
		}]
	}]
});
var TDirective = class TDirective {
	t = input.required(...ngDevMode ? [{ debugName: "t" }] : /* istanbul ignore next */ []);
	host = inject(ElementRef);
	lingui = inject(LinguiService);
	injector = inject(Injector);
	ngOnInit() {
		runInInjectionContext(this.injector, () => {
			effect(() => {
				this.lingui.locale();
				this.host.nativeElement.textContent = lookupBareString(this.lingui.i18n, this.t());
			});
		});
	}
	static ɵfac = i0.ɵɵngDeclareFactory({
		minVersion: "12.0.0",
		version: "22.3.4",
		ngImport: i0,
		type: TDirective,
		deps: [],
		target: i0.ɵɵFactoryTarget.Directive
	});
	static ɵdir = i0.ɵɵngDeclareDirective({
		minVersion: "17.1.0",
		version: "22.3.4",
		type: TDirective,
		isStandalone: true,
		selector: "[t]",
		inputs: { t: {
			classPropertyName: "t",
			publicName: "t",
			isSignal: true,
			isRequired: true,
			transformFunction: null
		} },
		ngImport: i0
	});
};
i0.ɵɵngDeclareClassMetadata({
	minVersion: "12.0.0",
	version: "22.3.4",
	ngImport: i0,
	type: TDirective,
	decorators: [{
		type: Directive,
		args: [{
			selector: "[t]",
			standalone: true
		}]
	}],
	propDecorators: { t: [{
		type: i0.Input,
		args: [{
			isSignal: true,
			alias: "t",
			required: true
		}]
	}] }
});
export { DEFAULT_SSR_TRANSFER_KEY, LINGUI_CONFIG, LINGUI_SSR_KEY, LinguiService, LinguiUnknownLocaleError, TDirective, TPipe, TPluralPipe, TSelectPipe, hydrateCatalog, provideLingui, serializeCatalog };

//# sourceMappingURL=tocdk-lingui-angular.mjs.map