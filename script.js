/**
 * RecrutaPro v3 — Interatividade enxuta (Vanilla JS, zero dependências externas)
 * - Header único responsivo (transição transparente -> pill ao rolar) + drawer acessível
 * - Fallback elegante para fotos ainda não adicionadas em ./assets/images/
 * - Painel interativo de Shortlist Anonimizada (3 finalistas comparáveis da mesma vaga)
 * - Filtro de depoimentos (Empresas vs. Profissionais)
 * - Construtor rápido de brief de vaga com envio e cópia para WhatsApp
 * - Modais nativos <dialog> (Banco de Talentos e Política LGPD)
 * - Reveal por IntersectionObserver + ano dinâmico no rodapé
 */

(() => {
	"use strict";

	// Número fictício de demonstração (formato válido BR com DDD 12)
	const WHATSAPP_NUMBER = "5512991234567";

	/* ------------------------------------------------------------------
	 * 1. Ano dinâmico no rodapé
	 * ------------------------------------------------------------------ */
	function initDynamicYear() {
		const yearEl = document.getElementById("current-year");
		if (yearEl) {
			yearEl.textContent = String(new Date().getFullYear());
		}
	}

	/* ------------------------------------------------------------------
	 * 2. Fallback elegante de imagens (monogramas caso o arquivo não exista)
	 * ------------------------------------------------------------------ */
	function initImageFallbacks() {
		const images = document.querySelectorAll("img[data-fallback-initials]");

		images.forEach((img) => {
			const applyFallback = () => {
				if (img.dataset.fallbackApplied === "true") return;
				img.dataset.fallbackApplied = "true";

				const container = img.closest("[data-avatar-container]");
				if (!container) return;

				const initials = img.dataset.fallbackInitials || "RP";
				const tone = img.dataset.fallbackTone || "accent";
				const size = img.dataset.fallbackSize || "card";

				const gradients = {
					accent: "from-slate-800 via-slate-900 to-accent-950/85 text-accent-300",
					emerald: "from-slate-800 via-slate-900 to-emerald-950/75 text-emerald-300",
					sky: "from-slate-800 via-slate-900 to-sky-950/80 text-sky-300",
					slate: "from-slate-800 via-slate-900 to-slate-950 text-slate-200",
				};

				const fallbackEl = document.createElement("div");
				fallbackEl.setAttribute("role", "img");
				fallbackEl.setAttribute("aria-label", img.alt || initials);

				if (size === "avatar") {
					fallbackEl.className =
						`w-full h-full flex items-center justify-center rounded-full bg-gradient-to-br ` +
						`${gradients[tone] || gradients.accent} font-display font-semibold text-sm tracking-tight select-none`;
					fallbackEl.textContent = initials;
				} else {
					// Mantém badges e link de LinkedIn (z-10) visíveis e clicáveis acima do monograma
					fallbackEl.className =
						`absolute inset-0 z-0 w-full h-full flex flex-col items-center justify-center bg-gradient-to-br ` +
						`${gradients[tone] || gradients.accent} overflow-hidden select-none p-6`;
					fallbackEl.innerHTML = `
                        <div class="absolute inset-0 surface-grid-subtle opacity-60" aria-hidden="true"></div>
                        <div class="relative w-20 h-20 rounded-2xl border border-white/10 bg-surface-950/55 flex items-center justify-center shadow-inner mb-3">
                            <span class="font-display font-bold text-2xl tracking-tight">${initials}</span>
                        </div>
                        <span class="relative font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">Retrato em breve</span>
                    `;
				}

				img.classList.add("hidden");
				container.insertBefore(fallbackEl, img);
			};

			if (img.complete && img.naturalWidth === 0) {
				applyFallback();
			} else {
				img.addEventListener("error", applyFallback, { once: true });
			}
		});
	}

	/* ------------------------------------------------------------------
	 * 3. Header único (pill ao rolar) + menu mobile acessível + link ativo
	 * ------------------------------------------------------------------ */
	function initNavigation() {
		const siteHeader = document.getElementById("site-header");

		if (siteHeader) {
			const updateHeader = () => {
				siteHeader.classList.toggle("is-scrolled", window.scrollY > 40);
			};
			window.addEventListener("scroll", updateHeader, { passive: true });
			window.addEventListener("resize", updateHeader, { passive: true });
			updateHeader();
		}

		// Menu Mobile Drawer
		const drawer = document.getElementById("mobile-drawer");
		const backdrop = document.getElementById("mobile-drawer-backdrop");
		const openBtns = document.querySelectorAll("[data-open-menu]");
		const closeBtns = document.querySelectorAll("[data-close-menu]");
		let lastTrigger = null;

		if (drawer && backdrop) {
			const setMenuOpen = (open, trigger = null) => {
				if (open && trigger) lastTrigger = trigger;

				drawer.classList.toggle("translate-x-full", !open);
				drawer.setAttribute("aria-hidden", open ? "false" : "true");
				if (open) {
					drawer.removeAttribute("inert");
				} else {
					drawer.setAttribute("inert", "");
				}

				backdrop.classList.toggle("hidden", !open);
				document.body.classList.toggle("overflow-hidden", open);
				openBtns.forEach((btn) => btn.setAttribute("aria-expanded", open ? "true" : "false"));

				if (open) {
					const closeBtn = drawer.querySelector("[data-close-menu]");
					if (closeBtn) closeBtn.focus({ preventScroll: true });
				} else if (lastTrigger) {
					lastTrigger.focus({ preventScroll: true });
					lastTrigger = null;
				}
			};

			openBtns.forEach((btn) => btn.addEventListener("click", () => setMenuOpen(true, btn)));
			closeBtns.forEach((btn) => btn.addEventListener("click", () => setMenuOpen(false)));
			backdrop.addEventListener("click", () => setMenuOpen(false));

			drawer.querySelectorAll("a[href^='#'], button[data-open-dialog]").forEach((el) => {
				el.addEventListener("click", () => setMenuOpen(false));
			});

			document.addEventListener("keydown", (event) => {
				if (event.key === "Escape" && drawer.getAttribute("aria-hidden") === "false") {
					setMenuOpen(false);
				}
			});
		}

		// Destaque de link ativo no scroll
		const navLinks = document.querySelectorAll("#site-header a[data-nav-link]");
		const sectionIds = Array.from(navLinks)
			.map((link) => link.getAttribute("href"))
			.filter((href) => href && href.startsWith("#"))
			.map((href) => href.slice(1));

		const sections = sectionIds
			.map((id) => document.getElementById(id))
			.filter(Boolean);

		const clearActiveLinks = () => {
			navLinks.forEach((link) => {
				link.classList.remove("is-active", "text-accent-300");
				link.classList.add("text-slate-300");
			});
		};

		if ("IntersectionObserver" in window && sections.length > 0) {
			const observer = new IntersectionObserver(
				(entries) => {
					entries.forEach((entry) => {
						if (!entry.isIntersecting) return;
						const activeId = entry.target.id;
						navLinks.forEach((link) => {
							const isActive = link.getAttribute("href") === `#${activeId}`;
							link.classList.toggle("is-active", isActive);
							link.classList.toggle("text-accent-300", isActive);
							link.classList.toggle("text-slate-300", !isActive);
						});
					});
				},
				{ rootMargin: "-30% 0px -58% 0px", threshold: 0 }
			);
			sections.forEach((section) => observer.observe(section));

			window.addEventListener(
				"scroll",
				() => {
					if (window.scrollY < 260) clearActiveLinks();
				},
				{ passive: true }
			);
		}
	}

	/* ------------------------------------------------------------------
	 * 4. Painel interativo de Shortlist Anonimizada (3 finalistas da mesma vaga)
	 * ------------------------------------------------------------------ */
	function initShortlistPanel() {
		const tabArray = Array.from(document.querySelectorAll("[data-shortlist-tab]"));
		const panel = document.getElementById("shortlist-detail");

		if (!tabArray.length || !panel) return;

		const profiles = {
			rp084: {
				tabId: "tab-rp084",
				code: "RP-2026-084",
				role: "Finalista #01 · Tech Lead Fullstack",
				subtitle: "Vaga RP-2026-042 · Foco em .NET, TypeScript & Azure",
				match: "94%",
				mode: "Remoto · Brasil",
				experience: "9 anos de exp.",
				salary: "R$ 19k – 22k (PJ)",
				availability: "Aviso de 20 dias",
				score: "9,4 / 10",
				status: "Shortlist verificada",
				highlight: "Liderança técnica de squad (8 pessoas) e migração de legado",
				summary:
					"Profissional em atuação estável, abordado via busca ativa. Histórico consistente em migrações de sistemas críticos em nuvem Azure e mentoria técnica de squads de 8 pessoas.",
				checks: [
					{
						title: "Identidade & vínculos",
						detail: "Dados, histórico profissional e perfis públicos consistentes.",
					},
					{
						title: "Coerência de carreira",
						detail: "Datas de saída e escopo confirmados em 2 referências diretas.",
					},
					{
						title: "Autoria técnica & live",
						detail: "Code review ao vivo sem indícios de cola ou assistência externa.",
					},
					{
						title: "Fit cultural & motivação",
						detail: "Busca autonomia técnica e estabilidade — aderente ao momento do cliente.",
					},
				],
				headhunter: "Carla Souza",
				headhunterRole: "Headhunter Sênior · Tech & Dados",
				headhunterInitials: "CS",
				headhunterTone: "accent",
			},
			rp087: {
				tabId: "tab-rp087",
				code: "RP-2026-087",
				role: "Finalista #02 · Tech Lead Fullstack",
				subtitle: "Vaga RP-2026-042 · Foco em .NET, React & AWS",
				match: "91%",
				mode: "Remoto · Brasil",
				experience: "7 anos de exp.",
				salary: "R$ 17k – 19,5k (PJ)",
				availability: "Início em 10 dias",
				score: "9,1 / 10",
				status: "Shortlist verificada",
				highlight: "Melhor custo-benefício e início rápido para entrega de produto",
				summary:
					"Perfil mão na massa com forte vivência em SaaS B2B e ciclos curtos de entrega. Excelente comunicação com Produto e ótima opção caso a prioridade seja acelerar a entrada no time dentro do orçamento.",
				checks: [
					{
						title: "Identidade & vínculos",
						detail: "Trajetória, formação e repositórios públicos validados.",
					},
					{
						title: "Coerência de carreira",
						detail: "Evolução clara de pleno a líder técnico em 2 referências diretas.",
					},
					{
						title: "Autoria técnica & live",
						detail: "Desafio de API + front-end explicado em tempo real com domínio próprio.",
					},
					{
						title: "Fit cultural & motivação",
						detail: "Aderente a ambiente ágil, contato próximo com negócio e autonomia.",
					},
				],
				headhunter: "Carla Souza",
				headhunterRole: "Headhunter Sênior · Tech & Dados",
				headhunterInitials: "CS",
				headhunterTone: "accent",
			},
			rp092: {
				tabId: "tab-rp092",
				code: "RP-2026-092",
				role: "Finalista #03 · Tech Lead Fullstack",
				subtitle: "Vaga RP-2026-042 · Foco em C#/.NET, Node.js & Kubernetes",
				match: "88%",
				mode: "Remoto · Brasil",
				experience: "11 anos de exp.",
				salary: "R$ 21k – 23,5k (PJ)",
				availability: "Aviso de 30 dias",
				score: "8,9 / 10",
				status: "Shortlist verificada",
				highlight: "Maior senioridade em arquitetura distribuída e observabilidade",
				summary:
					"Maior profundidade em microsserviços de alto volume, observabilidade e redução de custos em cloud. Recomendada se o principal desafio da cadeira for reestruturar arquitetura antes de escalar o time.",
				checks: [
					{
						title: "Identidade & vínculos",
						detail: "Perfis profissionais, palestras e histórico corporativo conferidos.",
					},
					{
						title: "Coerência de carreira",
						detail: "Resultados de performance e disponibilidade validados com ex-gestor.",
					},
					{
						title: "Autoria técnica & live",
						detail: "Análise de system design conduzida ao vivo com justificativas sólidas.",
					},
					{
						title: "Fit cultural & motivação",
						detail: "Busca desafio arquitetural de longo prazo e clareza em roadmap técnico.",
					},
				],
				headhunter: "Carla Souza",
				headhunterRole: "Headhunter Sênior · Tech & Dados",
				headhunterInitials: "CS",
				headhunterTone: "accent",
			},
		};

		const renderProfile = (key, moveFocus = false) => {
			const p = profiles[key];
			if (!p) return;

			tabArray.forEach((tab) => {
				const active = tab.dataset.shortlistTab === key;
				tab.setAttribute("aria-selected", active ? "true" : "false");
				tab.setAttribute("tabindex", active ? "0" : "-1");
				tab.classList.toggle("bg-slate-800/90", active);
				tab.classList.toggle("border-accent-400/55", active);
				tab.classList.toggle("shadow-lg", active);
				tab.classList.toggle("shadow-black/30", active);
				tab.classList.toggle("bg-surface-950/45", !active);
				tab.classList.toggle("border-slate-800/80", !active);
				if (active && moveFocus) {
					tab.focus();
				}
			});

			panel.setAttribute("aria-labelledby", p.tabId);

			const checkItems = p.checks
				.map(
					(c) => `
                    <div class="rounded-xl border border-slate-800/90 bg-surface-950/60 p-3.5">
                        <div class="flex items-center justify-between gap-2 mb-1">
                            <span class="text-xs font-semibold text-slate-100">${c.title}</span>
                            <span class="inline-flex items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-wide text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2 py-0.5 rounded-full shrink-0">
                                <svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                                OK
                            </span>
                        </div>
                        <p class="text-xs text-slate-400 leading-relaxed">${c.detail}</p>
                    </div>`
				)
				.join("");

			panel.classList.remove("panel-animate");
			void panel.offsetWidth;
			panel.innerHTML = `
                <div class="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-800/80">
                    <div>
                        <div class="flex flex-wrap items-center gap-2 mb-2">
                            <span class="font-mono text-[11px] font-medium text-accent-300 bg-accent-400/10 border border-accent-400/20 px-2.5 py-0.5 rounded-full">${p.code}</span>
                            <span class="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-300 bg-emerald-400/10 border border-emerald-400/20 px-2.5 py-0.5 rounded-full">
                                <span class="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true"></span>
                                ${p.status}
                            </span>
                        </div>
                        <h3 class="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">${p.role}</h3>
                        <p class="text-sm text-slate-400 mt-0.5">${p.subtitle}</p>
                    </div>

                    <div class="flex items-center gap-3 bg-surface-950/70 border border-slate-800 rounded-2xl px-4 py-2.5">
                        <div class="text-right">
                            <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Aderência</p>
                            <p class="font-display text-xl font-bold text-accent-300 tabular-nums">${p.match}</p>
                        </div>
                        <div class="h-8 w-px bg-slate-800" aria-hidden="true"></div>
                        <div>
                            <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Entrevista</p>
                            <p class="font-display text-base font-semibold text-white tabular-nums">${p.score}</p>
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-b border-slate-800/80 text-xs">
                    <div>
                        <span class="block font-mono text-[10px] uppercase tracking-wider text-slate-500">Modelo</span>
                        <span class="text-slate-200 font-medium mt-0.5 block">${p.mode}</span>
                    </div>
                    <div>
                        <span class="block font-mono text-[10px] uppercase tracking-wider text-slate-500">Experiência</span>
                        <span class="text-slate-200 font-medium mt-0.5 block tabular-nums">${p.experience}</span>
                    </div>
                    <div>
                        <span class="block font-mono text-[10px] uppercase tracking-wider text-slate-500">Pretensão</span>
                        <span class="text-slate-200 font-medium mt-0.5 block tabular-nums">${p.salary}</span>
                    </div>
                    <div>
                        <span class="block font-mono text-[10px] uppercase tracking-wider text-slate-500">Disponibilidade</span>
                        <span class="text-slate-200 font-medium mt-0.5 block">${p.availability}</span>
                    </div>
                </div>

                <div class="mt-4 rounded-xl border border-accent-400/20 bg-accent-400/[0.06] px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-xs">
                    <span class="font-mono text-[10px] uppercase tracking-wider text-accent-300 font-semibold">Diferencial na comparação:</span>
                    <span class="text-slate-200">${p.highlight}</span>
                </div>

                <div class="py-5">
                    <p class="font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-3">Auditoria de integridade (IA + revisão humana)</p>
                    <div class="grid sm:grid-cols-2 gap-3">
                        ${checkItems}
                    </div>
                </div>

                <div class="rounded-2xl bg-surface-950/75 border border-slate-800/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div class="space-y-1.5 max-w-xl">
                        <p class="font-mono text-[10px] uppercase tracking-wider text-accent-300">Parecer da especialista</p>
                        <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">"${p.summary}"</p>
                    </div>
                    <a href="#equipe" class="shrink-0 flex items-center gap-2.5 group rounded-xl p-1.5 -m-1.5 hover:bg-slate-900 transition-colors">
                        <span class="w-9 h-9 rounded-full border bg-accent-500/15 text-accent-300 border-accent-400/25 flex items-center justify-center font-display font-bold text-xs">${p.headhunterInitials}</span>
                        <div class="text-left">
                            <span class="block text-xs font-semibold text-white group-hover:text-accent-300 transition-colors">${p.headhunter}</span>
                            <span class="block text-[11px] text-slate-400">${p.headhunterRole}</span>
                        </div>
                    </a>
                </div>
            `;
			panel.classList.add("panel-animate");
		};

		tabArray.forEach((tab, index) => {
			tab.addEventListener("click", () => {
				renderProfile(tab.dataset.shortlistTab, false);
			});

			tab.addEventListener("keydown", (event) => {
				let targetIndex = null;
				if (event.key === "ArrowDown" || event.key === "ArrowRight") {
					targetIndex = (index + 1) % tabArray.length;
				} else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
					targetIndex = (index - 1 + tabArray.length) % tabArray.length;
				} else if (event.key === "Home") {
					targetIndex = 0;
				} else if (event.key === "End") {
					targetIndex = tabArray.length - 1;
				}
				if (targetIndex !== null) {
					event.preventDefault();
					renderProfile(tabArray[targetIndex].dataset.shortlistTab, true);
				}
			});
		});
	}

	/* ------------------------------------------------------------------
	 * 5. Filtro de depoimentos (Todos | Empresas | Profissionais)
	 * ------------------------------------------------------------------ */
	function initTestimonialFilter() {
		const buttons = document.querySelectorAll("[data-testimonial-filter]");
		const cards = document.querySelectorAll("[data-testimonial-category]");

		if (!buttons.length || !cards.length) return;

		buttons.forEach((btn) => {
			btn.addEventListener("click", () => {
				const filter = btn.dataset.testimonialFilter;

				buttons.forEach((b) => {
					const active = b === btn;
					b.setAttribute("aria-pressed", active ? "true" : "false");
					b.classList.toggle("bg-accent-400", active);
					b.classList.toggle("text-surface-950", active);
					b.classList.toggle("border-accent-400", active);
					b.classList.toggle("font-semibold", active);
					b.classList.toggle("bg-surface-900", !active);
					b.classList.toggle("text-slate-300", !active);
					b.classList.toggle("border-slate-800", !active);
					b.classList.toggle("font-medium", !active);
				});

				cards.forEach((card) => {
					const matches = filter === "todos" || card.dataset.testimonialCategory === filter;
					card.classList.toggle("is-hidden", !matches);
				});
			});
		});
	}

	/* ------------------------------------------------------------------
	 * 6. Brief rápido de vaga (monta mensagem WhatsApp + estimativa de SLA)
	 * ------------------------------------------------------------------ */
	function initBriefBuilder() {
		const state = {
			area: "Tech & Dados",
			modelo: "Remoto",
			urgencia: "Alta (até 15 dias)",
			empresa: "",
		};

		const slaMap = {
			"Tech & Dados|Alta (até 15 dias)": "7 a 10 dias úteis",
			"Tech & Dados|Planejada (30 dias)": "10 a 14 dias úteis",
			"Tech & Dados|Confidencial": "12 a 15 dias úteis",
			"Liderança & Gestão|Alta (até 15 dias)": "10 a 14 dias úteis",
			"Liderança & Gestão|Planejada (30 dias)": "12 a 18 dias úteis",
			"Liderança & Gestão|Confidencial": "15 a 20 dias úteis",
			"Comercial B2B|Alta (até 15 dias)": "6 a 9 dias úteis",
			"Comercial B2B|Planejada (30 dias)": "8 a 12 dias úteis",
			"Comercial B2B|Confidencial": "10 a 14 dias úteis",
			"Indústria & Operações|Alta (até 15 dias)": "7 a 11 dias úteis",
			"Indústria & Operações|Planejada (30 dias)": "10 a 15 dias úteis",
			"Indústria & Operações|Confidencial": "12 a 16 dias úteis",
		};

		const previewEl = document.getElementById("brief-preview");
		const slaEl = document.getElementById("brief-sla");
		const waLink = document.getElementById("brief-whatsapp-link");
		const copyBtn = document.getElementById("brief-copy-btn");
		const companyInput = document.getElementById("brief-company");

		if (!previewEl || !waLink) return;

		const buildMessage = () => {
			const origin = state.empresa.trim()
				? `Aqui é da ${state.empresa.trim()}.`
				: "Gostaria de conversar sobre uma posição em aberto.";

			return [
				"Olá, equipe RecrutaPro! Vim pelo site.",
				origin,
				`• Frente: ${state.area}`,
				`• Formato: ${state.modelo}`,
				`• Prioridade: ${state.urgencia}`,
				"Podemos agendar um alinhamento rápido de perfil?",
			].join("\n");
		};

		const updateUI = () => {
			const message = buildMessage();
			previewEl.textContent = message;

			const slaKey = `${state.area}|${state.urgencia}`;
			if (slaEl) {
				slaEl.textContent = slaMap[slaKey] || "7 a 12 dias úteis";
			}

			waLink.setAttribute(
				"href",
				`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
			);
		};

		const bindOptionGroup = (groupName, key) => {
			const groupBtns = document.querySelectorAll(`[data-brief-${groupName}]`);
			groupBtns.forEach((btn) => {
				btn.addEventListener("click", () => {
					const value = btn.getAttribute(`data-brief-${groupName}`);
					if (!value) return;
					state[key] = value;

					groupBtns.forEach((b) => {
						const active = b === btn;
						b.setAttribute("aria-pressed", active ? "true" : "false");
						b.classList.toggle("bg-accent-400/15", active);
						b.classList.toggle("border-accent-400/60", active);
						b.classList.toggle("text-accent-200", active);
						b.classList.toggle("bg-surface-950/60", !active);
						b.classList.toggle("border-slate-800", !active);
						b.classList.toggle("text-slate-300", !active);
					});

					updateUI();
				});
			});
		};

		bindOptionGroup("area", "area");
		bindOptionGroup("modelo", "modelo");
		bindOptionGroup("urgencia", "urgencia");

		// Atalhos vindos dos cards de modalidades
		document.querySelectorAll("[data-select-area]").forEach((link) => {
			link.addEventListener("click", () => {
				const targetArea = link.dataset.selectArea;
				const matchBtn = Array.from(document.querySelectorAll("[data-brief-area]")).find(
					(b) => b.getAttribute("data-brief-area") === targetArea
				);
				if (matchBtn) matchBtn.click();
			});
		});

		if (companyInput) {
			companyInput.addEventListener("input", () => {
				state.empresa = companyInput.value;
				updateUI();
			});
		}

		if (copyBtn) {
			copyBtn.addEventListener("click", async () => {
				const label = copyBtn.querySelector("[data-copy-label]");
				const originalText = label ? label.textContent : "Copiar mensagem";
				try {
					await navigator.clipboard.writeText(buildMessage());
					if (label) label.textContent = "Mensagem copiada!";
				} catch {
					const temp = document.createElement("textarea");
					temp.value = buildMessage();
					temp.style.position = "fixed";
					temp.style.opacity = "0";
					document.body.appendChild(temp);
					temp.select();
					try {
						document.execCommand("copy");
						if (label) label.textContent = "Mensagem copiada!";
					} catch {
						if (label) label.textContent = "Selecione e copie";
					}
					document.body.removeChild(temp);
				}

				copyBtn.classList.add("border-emerald-400/50", "text-emerald-300");
				window.setTimeout(() => {
					if (label) label.textContent = originalText;
					copyBtn.classList.remove("border-emerald-400/50", "text-emerald-300");
				}, 2200);
			});
		}

		updateUI();
	}

	/* ------------------------------------------------------------------
	 * 7. Modais nativos <dialog> (Banco de Talentos e Política LGPD)
	 * ------------------------------------------------------------------ */
	function initDialogs() {
		document.querySelectorAll("[data-open-dialog]").forEach((trigger) => {
			trigger.addEventListener("click", () => {
				const dialogId = trigger.dataset.openDialog;
				const dialog = document.getElementById(dialogId);
				if (dialog && typeof dialog.showModal === "function") {
					dialog.showModal();
				}
			});
		});

		document.querySelectorAll("dialog").forEach((dialog) => {
			dialog.querySelectorAll("[data-close-dialog]").forEach((btn) => {
				btn.addEventListener("click", () => dialog.close());
			});

			// Fecha apenas ao clicar diretamente no ::backdrop (evita fechar ao escolher <option>)
			dialog.addEventListener("click", (event) => {
				if (event.target === dialog) {
					dialog.close();
				}
			});
		});

		// Simulação de envio do Banco de Talentos (demo sem back-end)
		const candidateForm = document.getElementById("candidate-form");
		const candidateFeedback = document.getElementById("candidate-feedback");
		if (candidateForm && candidateFeedback) {
			candidateForm.addEventListener("submit", (event) => {
				event.preventDefault();
				if (!candidateForm.checkValidity()) {
					candidateForm.reportValidity();
					return;
				}
				const formData = new FormData(candidateForm);
				const firstName =
					String(formData.get("cand_nome") || "").trim().split(" ")[0] || "profissional";
				candidateForm.classList.add("hidden");
				candidateFeedback.classList.remove("hidden");
				const nameSlot = candidateFeedback.querySelector("[data-candidate-name]");
				if (nameSlot) nameSlot.textContent = firstName;
			});

			const candDialog = document.getElementById("modal-candidato");
			if (candDialog) {
				candDialog.addEventListener("close", () => {
					candidateForm.reset();
					candidateForm.classList.remove("hidden");
					candidateFeedback.classList.add("hidden");
				});
			}
		}
	}

	/* ------------------------------------------------------------------
	 * 8. Reveal progressivo com IntersectionObserver
	 * ------------------------------------------------------------------ */
	function initRevealObserver() {
		const targets = document.querySelectorAll(".reveal");
		if (!targets.length) return;

		if (!("IntersectionObserver" in window)) {
			targets.forEach((el) => el.classList.add("is-visible"));
			return;
		}

		const observer = new IntersectionObserver(
			(entries, obs) => {
				entries.forEach((entry) => {
					if (!entry.isIntersecting) return;
					entry.target.classList.add("is-visible");
					obs.unobserve(entry.target);
				});
			},
			{ threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
		);

		targets.forEach((el) => observer.observe(el));
	}

	/* ------------------------------------------------------------------
	 * Boot
	 * ------------------------------------------------------------------ */
	document.addEventListener("DOMContentLoaded", () => {
		initDynamicYear();
		initImageFallbacks();
		initNavigation();
		initShortlistPanel();
		initTestimonialFilter();
		initBriefBuilder();
		initDialogs();
		initRevealObserver();
	});
})();