(function () {

      "use strict";

      const GAME_TITLE = "アイドル運営の達人";
      const GROUP_NAME = "MyWife!";
      const SHARE_URL = (window.location && /^https?:/.test(window.location.protocol)) ? (window.location.origin + window.location.pathname) : "https://tomatina8.github.io/themasterofidol/";
      const STORAGE_KEY = "idol_master_mywife_v4_best_fans";
      const START_YEAR = 2026;
      const INITIAL_FANS = 1000;
      const INITIAL_UNITY = 70;
      const MAX_MEMBERS = 10;
      const MAX_SLUMP_YEARS = 3;
      const SLUMP_GROWTH_THRESHOLD = 0.05;
      const OFFICE_GRAD_UNITY_PENALTY = 14;
      const ABILITY_MIN = 15;
      const ABILITY_MAX = 100;
      const GROWTH_MAX_AGE = 24;
      const AWAKEN_MAX_ABILITY = 52;
      const AWAKEN_CHANCE = 0.14;

      const INITIAL_ROSTER = [
        {
          name: "桜井 美月", age: 18, joinedYear: START_YEAR, gen: 1, role: "センター", ability: 50, portraitBase: "assets/member-mizuki",
          visual: { hairStyle: 1, hairTone: 0, bangStyle: 0, outfitStyle: 0, accessory: 1, eyeStyle: 0, bgPattern: 0 }
        },
        {
          name: "橘 凛", age: 19, joinedYear: START_YEAR, gen: 1, role: "ダンス", ability: 48, portraitBase: "assets/member-rin",
          visual: { hairStyle: 3, hairTone: 1, bangStyle: 1, outfitStyle: 1, accessory: 0, eyeStyle: 1, bgPattern: 1 }
        },
        {
          name: "青山 琴音", age: 20, joinedYear: START_YEAR, gen: 1, role: "ボーカル", ability: 56, portraitBase: "assets/member-kotone",
          visual: { hairStyle: 2, hairTone: 2, bangStyle: 2, outfitStyle: 2, accessory: 2, eyeStyle: 2, bgPattern: 2 }
        },
        {
          name: "白石 菜々子", age: 21, joinedYear: START_YEAR, gen: 1, role: "リーダー", ability: 62, portraitBase: "assets/member-nanako",
          visual: { hairStyle: 0, hairTone: 0, bangStyle: 1, outfitStyle: 3, accessory: 3, eyeStyle: 0, bgPattern: 3 }
        }
      ];

      const CANDIDATE_NAMES = [
        "結城 栞", "星野 陽菜", "藤原 紗良", "高梨 葵",
        "水瀬 柚希", "神崎 莉子", "早川 芽依", "桐谷 詩織",
        "佐伯 華恋", "宮本 彩羽", "長谷川 紬", "望月 優奈",
        "東雲 澪", "黒木 穂乃果", "相沢 桃香", "森永 凪",
        "天野 咲良", "小鳥遊 玲奈", "夏目 楓", "雨宮 結衣",
        "九条 澄玲", "一ノ瀬 杏", "松下 陽葵", "吉野 真白",
        "上杉 詩音", "葉月 菜乃", "三枝 琴葉", "篠原 凛花",
        "如月 咲希", "春野 心愛", "藤咲 瑠奈", "二宮 彩音"
      ];

      const EXTRA_LAST_NAMES = ["秋山", "西園寺", "朝倉", "五十嵐", "日向", "瀬川", "涼宮", "花澤", "黒沢", "白鳥"];
      const EXTRA_FIRST_NAMES = ["遥", "千尋", "真央", "梨花", "美咲", "里奈", "愛莉", "菜月", "希美", "明日香"];
      const ROLES = ["ボーカル", "ダンス", "MC・トーク", "ビジュアル", "パフォーマンス"];

      const CANDIDATE_ARCHETYPES = [
        {
          id: "star", label: "華のあるスター候補",
          desc: "注目度が非常に高くファン増の起爆剤になるが、周囲との摩擦で団結力が下がりやすい。",
          fanRate: 0.16, fanFlat: 650, unityDelta: -7, riskRate: 0.24, abilityMin: 54, abilityMax: 68
        },
        {
          id: "harmony", label: "協調性の高い優等生",
          desc: "既存メンバーになじみやすく団結力を保ちやすい。爆発力は控えめだが堅実。",
          fanRate: 0.08, fanFlat: 260, unityDelta: 3, riskRate: 0.05, abilityMin: 38, abilityMax: 52
        },
        {
          id: "skill", label: "即戦力の実力派",
          desc: "歌とダンスの完成度が高く安定した人気増が見込める。わずかに緊張感を生む。",
          fanRate: 0.12, fanFlat: 440, unityDelta: -2, riskRate: 0.10, abilityMin: 62, abilityMax: 76
        },
        {
          id: "buzz", label: "話題性抜群の個性派",
          desc: "SNSで一気に拡散する可能性を秘めるが、空振りや炎上リスクも抱える。",
          fanRate: 0.20, fanFlat: 800, unityDelta: -9, riskRate: 0.34, abilityMin: 42, abilityMax: 60
        },
        {
          id: "gem", label: "伸びしろ豊かな原石",
          desc: "若さと初々しさで好感度が高い。初期能力は控えめだが将来性があり、グループの若返りに貢献する。",
          fanRate: 0.09, fanFlat: 320, unityDelta: 0, riskRate: 0.08, abilityMin: 32, abilityMax: 46
        }
      ];

      // 落ち着いた大人向けのBGM・効果音エンジン（Web Audio API）
      const SoundEngine = (function () {
        let ctx = null;
        let masterGain = null;
        let bgmGain = null;
        let seGain = null;
        let enabled = true;
        let bgmTimer = null;
        let stepIndex = 0;

        const PROGRESSION = [
          { bass: 130.81, chord: [261.63, 329.63, 392.00, 493.88], melody: [523.25, 659.25, 587.33, 493.88] },
          { bass: 110.00, chord: [220.00, 261.63, 329.63, 392.00], melody: [440.00, 523.25, 493.88, 392.00] },
          { bass: 174.61, chord: [261.63, 329.63, 349.23, 440.00], melody: [523.25, 587.33, 659.25, 523.25] },
          { bass: 146.83, chord: [246.94, 293.66, 392.00, 440.00], melody: [493.88, 440.00, 392.00, 329.63] }
        ];

        function ensureContext() {
          if (ctx) {
            if (ctx.state === "suspended" && enabled) {
              ctx.resume().catch(function () {});
            }
            return true;
          }
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return false;
          try {
            ctx = new AudioCtx();
            masterGain = ctx.createGain();
            masterGain.gain.value = enabled ? 0.85 : 0;
            masterGain.connect(ctx.destination);
            bgmGain = ctx.createGain();
            bgmGain.gain.value = 0.22;
            bgmGain.connect(masterGain);
            seGain = ctx.createGain();
            seGain.gain.value = 0.42;
            seGain.connect(masterGain);
            return true;
          } catch (e) {
            return false;
          }
        }

        function playTone(freq, startTime, duration, type, peakGain, destNode, filterFreq) {
          if (!ctx || !destNode) return;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = type || "sine";
          osc.frequency.setValueAtTime(freq, startTime);
          gain.gain.setValueAtTime(0.0001, startTime);
          gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
          if (filterFreq) {
            const filter = ctx.createBiquadFilter();
            filter.type = "lowpass";
            filter.frequency.setValueAtTime(filterFreq, startTime);
            osc.connect(filter);
            filter.connect(gain);
          } else {
            osc.connect(gain);
          }
          gain.connect(destNode);
          osc.start(startTime);
          osc.stop(startTime + duration + 0.04);
        }

        function tickBgm() {
          if (!enabled || !ctx || ctx.state !== "running") return;
          const now = ctx.currentTime + 0.03;
          const barIdx = Math.floor(stepIndex / 4) % PROGRESSION.length;
          const beatIdx = stepIndex % 4;
          const bar = PROGRESSION[barIdx];
          if (beatIdx === 0) {
            playTone(bar.bass, now, 2.2, "sine", 0.24, bgmGain, 620);
            bar.chord.forEach(function (note, idx) {
              playTone(note, now + idx * 0.03, 1.8, "triangle", 0.065, bgmGain, 1100);
            });
          } else if (beatIdx === 2) {
            playTone(bar.chord[1], now, 0.9, "triangle", 0.045, bgmGain, 950);
            playTone(bar.chord[2], now + 0.02, 0.9, "triangle", 0.045, bgmGain, 950);
          }
          const mel = bar.melody[beatIdx];
          if (mel && (beatIdx === 0 || beatIdx === 1 || beatIdx === 3)) {
            playTone(mel, now, 0.72, "sine", 0.075, bgmGain, 1400);
          }
          stepIndex = (stepIndex + 1) % (PROGRESSION.length * 4);
        }

        function startBgm() {
          if (!enabled || !ensureContext() || bgmTimer !== null) return;
          tickBgm();
          bgmTimer = window.setInterval(tickBgm, 760);
        }

        function stopBgm() {
          if (bgmTimer !== null) {
            window.clearInterval(bgmTimer);
            bgmTimer = null;
          }
        }

        function setEnabled(nextState) {
          enabled = Boolean(nextState);
          if (ctx && masterGain) {
            const now = ctx.currentTime;
            masterGain.gain.cancelScheduledValues(now);
            masterGain.gain.setTargetAtTime(enabled ? 0.85 : 0.0001, now, 0.04);
          }
          if (enabled) startBgm();
          else stopBgm();
        }

        function playSe(kind) {
          if (!enabled || !ensureContext()) return;
          const now = ctx.currentTime + 0.01;
          if (kind === "click") {
            playTone(540, now, 0.08, "triangle", 0.16, seGain, 1500);
            playTone(720, now + 0.02, 0.09, "sine", 0.10, seGain, 1800);
          } else if (kind === "toggle") {
            playTone(480, now, 0.07, "sine", 0.14, seGain, 1400);
          } else if (kind === "good") {
            playTone(440.00, now, 0.22, "triangle", 0.18, seGain, 1800);
            playTone(554.37, now + 0.08, 0.26, "triangle", 0.18, seGain, 1800);
            playTone(659.25, now + 0.16, 0.42, "sine", 0.20, seGain, 2000);
          } else if (kind === "bad") {
            playTone(349.23, now, 0.24, "triangle", 0.18, seGain, 900);
            playTone(311.13, now + 0.11, 0.28, "triangle", 0.16, seGain, 850);
            playTone(261.63, now + 0.22, 0.45, "sine", 0.18, seGain, 800);
          } else if (kind === "awaken") {
            [523.25, 659.25, 783.99, 987.77, 1046.50].forEach(function (n, idx) {
              playTone(n, now + idx * 0.075, 0.48, "sine", 0.18, seGain, 2600);
              playTone(n * 0.5, now + idx * 0.075, 0.40, "triangle", 0.09, seGain, 1600);
            });
          } else if (kind === "graduate") {
            playTone(392.00, now, 0.35, "sine", 0.16, seGain, 1200);
            playTone(329.63, now + 0.15, 0.48, "sine", 0.16, seGain, 1100);
          } else if (kind === "end") {
            playTone(261.63, now, 0.9, "sine", 0.16, seGain, 1200);
            playTone(329.63, now + 0.08, 0.9, "triangle", 0.13, seGain, 1200);
            playTone(392.00, now + 0.16, 1.0, "sine", 0.15, seGain, 1400);
            playTone(523.25, now + 0.24, 1.1, "sine", 0.14, seGain, 1600);
          }
        }

        document.addEventListener("visibilitychange", function () {
          if (document.hidden) {
            stopBgm();
          } else if (enabled && ctx) {
            if (ctx.state === "suspended") ctx.resume().catch(function () {});
            startBgm();
          }
        });

        return {
          unlockAndStart: startBgm,
          setEnabled: setEnabled,
          isEnabled: function () { return enabled; },
          playSe: playSe
        };
      })();

      // メンバービジュアル（肌色#FEECDF・落ち着いた色調のインラインSVG）
      function hashString(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
          h ^= str.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return Math.abs(h);
      }

      function generateVisualFromSeed(seedText) {
        const h = hashString(seedText);
        return {
          hairStyle: h % 6,
          hairTone: (h >> 3) % 4,
          bangStyle: (h >> 5) % 4,
          outfitStyle: (h >> 7) % 4,
          accessory: (h >> 9) % 5,
          eyeStyle: (h >> 12) % 3,
          bgPattern: (h >> 14) % 4
        };
      }

      function createMemberAvatarSVG(member) {
        const v = (member && member.visual) ? member.visual : generateVisualFromSeed((member && member.name) || "member");
        const hairTones = ["#1E2633", "#343F52", "#4B3A42", "#5A303B"];
        const hairColor = hairTones[v.hairTone % hairTones.length];
        const skinColor = "#FEECDF";
        const skinShade = "#E6CFC0";
        const inkColor = "#1E2633";
        const accentColor = "#8A3846";
        const cheekColor = "#CF7E87";
        const bgColors = ["#F4F2ED", "#EAE6DE", "#F2EAEC", "#E8EBF0"];
        const bgColor = bgColors[v.bgPattern % bgColors.length];

        let bgDecor = "";
        if (v.bgPattern === 0) bgDecor = '<circle cx="52" cy="14" r="10" fill="#8A3846" fill-opacity="0.10"/>';
        else if (v.bgPattern === 1) bgDecor = '<path d="M0 44 L64 20 L64 64 L0 64 Z" fill="#1E2633" fill-opacity="0.06"/>';
        else if (v.bgPattern === 2) bgDecor = '<circle cx="14" cy="14" r="12" fill="#1E2633" fill-opacity="0.06"/>';
        else bgDecor = '<rect x="0" y="0" width="64" height="16" fill="#8A3846" fill-opacity="0.08"/>';

        let backHair = "";
        if (v.hairStyle === 0) backHair = '<path d="M14 28 C14 14 22 8 32 8 C42 8 50 14 50 28 L51 44 C46 47 18 47 13 44 Z" fill="' + hairColor + '"/>';
        else if (v.hairStyle === 1) backHair = '<path d="M14 28 C14 13 21 8 32 8 C43 8 50 13 50 28 L52 58 L12 58 Z" fill="' + hairColor + '"/>';
        else if (v.hairStyle === 2) backHair = '<path d="M14 27 C13 13 22 8 32 8 C42 8 51 13 50 27 C52 36 53 45 49 54 L15 54 C11 45 12 36 14 27 Z" fill="' + hairColor + '"/>';
        else if (v.hairStyle === 3) backHair = '<path d="M15 28 C15 14 22 9 32 9 C42 9 49 14 49 28 L47 38 L17 38 Z" fill="' + hairColor + '"/>';
        else if (v.hairStyle === 4) {
          backHair = '<path d="M44 16 C54 18 57 32 53 48 C48 45 46 36 45 26 Z" fill="' + hairColor + '"/>' +
            '<path d="M16 28 C16 14 22 9 32 9 C42 9 48 14 48 28 L46 37 L18 37 Z" fill="' + hairColor + '"/>';
        } else {
          backHair = '<circle cx="15" cy="24" r="6" fill="' + hairColor + '"/><circle cx="49" cy="24" r="6" fill="' + hairColor + '"/>' +
            '<path d="M16 28 C16 14 22 9 32 9 C42 9 48 14 48 28 L47 39 L17 39 Z" fill="' + hairColor + '"/>';
        }

        let outfit = "";
        if (v.outfitStyle === 0) {
          outfit = '<path d="M10 64 C12 51 20 46 32 46 C44 46 52 51 54 64 Z" fill="' + inkColor + '"/>' +
            '<path d="M25 47 L32 56 L39 47 Z" fill="#FFFFFF"/><path d="M29 51 L32 54 L35 51 L33 57 L31 57 Z" fill="' + accentColor + '"/>';
        } else if (v.outfitStyle === 1) {
          outfit = '<path d="M10 64 C12 51 20 46 32 46 C44 46 52 51 54 64 Z" fill="' + accentColor + '"/>' +
            '<path d="M23 47 L32 55 L41 47 L38 45 L32 50 L26 45 Z" fill="#FFFFFF"/>';
        } else if (v.outfitStyle === 2) {
          outfit = '<path d="M10 64 C12 51 20 46 32 46 C44 46 52 51 54 64 Z" fill="#FFFFFF" stroke="' + inkColor + '" stroke-width="1"/>' +
            '<path d="M27 48 L32 53 L37 48 L35 58 L29 58 Z" fill="' + inkColor + '"/>';
        } else {
          outfit = '<path d="M10 64 C12 51 20 46 32 46 C44 46 52 51 54 64 Z" fill="' + inkColor + '"/>' +
            '<path d="M22 48 C26 53 38 53 42 48" fill="none" stroke="#F4F2ED" stroke-width="2"/><circle cx="32" cy="54" r="2.6" fill="' + accentColor + '"/>';
        }

        let eyes = "";
        if (v.eyeStyle === 0) {
          eyes = '<ellipse cx="26.5" cy="31" rx="2.1" ry="2.4" fill="' + inkColor + '"/><ellipse cx="37.5" cy="31" rx="2.1" ry="2.4" fill="' + inkColor + '"/>' +
            '<circle cx="27.1" cy="30.2" r="0.7" fill="#FFFFFF"/><circle cx="38.1" cy="30.2" r="0.7" fill="#FFFFFF"/>';
        } else if (v.eyeStyle === 1) {
          eyes = '<path d="M24 30.8 Q26.5 29 29 30.8" fill="none" stroke="' + inkColor + '" stroke-width="1.5" stroke-linecap="round"/>' +
            '<path d="M35 30.8 Q37.5 29 40 30.8" fill="none" stroke="' + inkColor + '" stroke-width="1.5" stroke-linecap="round"/>' +
            '<circle cx="26.5" cy="31.5" r="1.7" fill="' + inkColor + '"/><circle cx="37.5" cy="31.5" r="1.7" fill="' + inkColor + '"/>';
        } else {
          eyes = '<circle cx="26.5" cy="31" r="2.2" fill="' + inkColor + '"/><circle cx="37.5" cy="31" r="2.2" fill="' + inkColor + '"/>' +
            '<circle cx="26" cy="30.2" r="0.75" fill="#FFFFFF"/><circle cx="37" cy="30.2" r="0.75" fill="#FFFFFF"/>';
        }

        let bangs = "";
        if (v.bangStyle === 0) bangs = '<path d="M18 27 C19 16 25 12 32 12 C39 12 45 16 46 27 C42 24 38 23 32 24 C26 23 22 24 18 27 Z" fill="' + hairColor + '"/>';
        else if (v.bangStyle === 1) bangs = '<path d="M18 28 C18 16 25 12 32 12 C40 12 46 17 46 27 C41 21 31 20 22 26 Z" fill="' + hairColor + '"/>';
        else if (v.bangStyle === 2) {
          bangs = '<path d="M18 29 C18 17 24 12 32 13 C28 19 25 23 20 29 Z" fill="' + hairColor + '"/>' +
            '<path d="M46 29 C46 17 40 12 32 13 C36 19 39 23 44 29 Z" fill="' + hairColor + '"/>';
        } else bangs = '<path d="M18 26 C19 15 24 12 32 12 C40 12 45 15 46 26 L42 23 L38 25 L34 22 L30 25 L25 22 L21 25 Z" fill="' + hairColor + '"/>';

        let accessory = "";
        if (v.accessory === 1) accessory = '<rect x="38" y="20" width="6" height="2.2" rx="1" transform="rotate(14 41 21)" fill="' + accentColor + '"/>';
        else if (v.accessory === 2) accessory = '<path d="M18 22 C20 12 44 12 46 22" fill="none" stroke="' + accentColor + '" stroke-width="2.2" stroke-linecap="round"/>';
        else if (v.accessory === 3) {
          accessory = '<circle cx="19" cy="35" r="1.7" fill="#FFFFFF" stroke="' + accentColor + '" stroke-width="0.8"/>' +
            '<circle cx="45" cy="35" r="1.7" fill="#FFFFFF" stroke="' + accentColor + '" stroke-width="0.8"/>';
        } else if (v.accessory === 4) accessory = '<path d="M18 19 L23 17 L21 22 Z M26 16 L23 17 L25 21 Z" fill="' + accentColor + '"/>';

        return (
          '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
          '<rect width="64" height="64" fill="' + bgColor + '"/>' + bgDecor + backHair + outfit +
          '<rect x="28.5" y="40" width="7" height="8" rx="3" fill="' + skinShade + '"/>' +
          '<ellipse cx="32" cy="31" rx="12.5" ry="13.5" fill="' + skinColor + '" stroke="' + inkColor + '" stroke-width="0.7" stroke-opacity="0.22"/>' +
          '<ellipse cx="23.5" cy="34.5" rx="2.3" ry="1.2" fill="' + cheekColor + '" fill-opacity="0.44"/>' +
          '<ellipse cx="40.5" cy="34.5" rx="2.3" ry="1.2" fill="' + cheekColor + '" fill-opacity="0.44"/>' +
          eyes +
          '<path d="M29.4 37.8 Q32 39.8 34.6 37.8" fill="none" stroke="' + accentColor + '" stroke-width="1.35" stroke-linecap="round"/>' +
          bangs + accessory + '</svg>'
        );
      }


      // 外部生成画像（.jpg -> .png -> インラインSVG）のフォールバック付きレンダラー
      const SCENE_IMAGE_MAP = {
        "マーケティング": "assets/event-marketing",
        "スカウト": "assets/event-scout",
        "スキャンダル対応": "assets/event-scandal",
        "メンバートラブル": "assets/event-scandal",
        "グループ運営": "assets/event-management",
        "世代交代・進路": "assets/event-management",
        "将来と解散の協議": "assets/event-management"
      };

      function attachImageFallback(imgEl, pngPath, onAllFail) {
        if (!imgEl) return;
        imgEl.dataset.triedPng = "0";
        imgEl.onerror = function () {
          if (imgEl.dataset.triedPng === "0" && pngPath) {
            imgEl.dataset.triedPng = "1";
            imgEl.src = pngPath;
          } else {
            imgEl.onerror = null;
            if (typeof onAllFail === "function") onAllFail();
          }
        };
      }

      const ADDITIONAL_HAIR_BASES = [
        "assets/parts/hair-ponytail",
        "assets/parts/hair-twintail",
        "assets/parts/hair-wave",
        "assets/parts/hair-short",
        "assets/parts/hair-bun"
      ];

      function getLayeredRecipe(member) {
        const seed = (member && member.name ? member.name : "trainee") + "_" + (member && member.joinedYear ? member.joinedYear : "new");
        const h = hashString(seed);
        const v = (member && member.visual) ? member.visual : generateVisualFromSeed(seed);
        return {
          hairBase: ADDITIONAL_HAIR_BASES[(v.hairStyle + h) % ADDITIONAL_HAIR_BASES.length],
          bgIdx: (v.bgPattern + (h >> 2)) % 6,
          toneIdx: (v.hairTone + (h >> 4)) % 5,
          accType: (v.accessory + (h >> 6)) % 4, // 0:なし, 1:ティアラ, 2:リボン, 3:ティアラ+リボン
          hasSparkle: ((h >> 8) % 2) === 0,
          hasFrame: ((h >> 9) % 3) !== 0
        };
      }

      function createPartLayerImg(basePath, className, altText, onAllFail) {
        const img = document.createElement("img");
        img.className = "avatar-layer " + className;
        img.alt = altText || "";
        img.src = basePath + ".png";
        attachImageFallback(img, basePath + ".jpg", function () {
          if (typeof onAllFail === "function") onAllFail(img);
          else img.remove();
        });
        return img;
      }

      function renderMemberAvatar(container, member) {
        if (!container) return;
        // 初期メンバー（専用ポートレートあり）
        if (member && member.portraitBase) {
          container.innerHTML = "";
          const img = document.createElement("img");
          img.src = member.portraitBase + ".jpg";
          img.alt = member.name || "メンバー";
          attachImageFallback(img, member.portraitBase + ".png", function () {
            container.innerHTML = createMemberAvatarSVG(member);
          });
          container.appendChild(img);
          return;
        }

        // 追加メンバー・スカウト候補（透過PNGパーツのランダムレイヤー合成）
        const recipe = getLayeredRecipe(member);
        container.innerHTML = "";
        const stage = document.createElement("div");
        stage.className = "avatar-stage avatar-bg-" + recipe.bgIdx;

        // 1) 髪型・キャラクターベース（未配置ならSVGへフォールバック）
        const baseImg = createPartLayerImg(
          recipe.hairBase,
          "avatar-layer-base avatar-tone-" + recipe.toneIdx,
          (member && member.name) ? member.name : "メンバー",
          function () {
            container.innerHTML = createMemberAvatarSVG(member);
          }
        );
        stage.appendChild(baseImg);

        // 2) キラキラ・花びらエフェクト
        if (recipe.hasSparkle) {
          stage.appendChild(createPartLayerImg("assets/parts/acc-sparkle", "avatar-layer-fx", ""));
        }

        // 3) アクセサリー（ミニティアラ / リボン）
        if (recipe.accType === 1 || recipe.accType === 3) {
          stage.appendChild(createPartLayerImg("assets/parts/acc-tiara", "avatar-layer-tiara", ""));
        }
        if (recipe.accType === 2 || recipe.accType === 3) {
          stage.appendChild(createPartLayerImg("assets/parts/acc-ribbon", "avatar-layer-ribbon", ""));
        }

        // 4) ゴールドフレーム装飾
        if (recipe.hasFrame) {
          stage.appendChild(createPartLayerImg("assets/parts/acc-frame", "avatar-layer-fx", ""));
        }

        container.appendChild(stage);
      }

      function updateEventSceneImage(ev) {
        const sceneImg = document.getElementById("eventSceneImg");
        if (!sceneImg) return;
        const base = SCENE_IMAGE_MAP[ev.category] || "assets/event-management";
        sceneImg.style.display = "block";
        attachImageFallback(sceneImg, base + ".png", function () {
          sceneImg.style.display = "none";
        });
        sceneImg.src = base + ".jpg";
      }

      // ヒーロー背景・覚醒背景の .jpg -> .png フォールバック設定
      (function setupStaticMediaFallbacks() {
        const heroImg = document.getElementById("heroBannerImg");
        if (heroImg) {
          attachImageFallback(heroImg, heroImg.dataset.fallbackPng, function () {
            heroImg.style.display = "none";
          });
        }
        const awImg = document.getElementById("awakeningBgImg");
        if (awImg) {
          attachImageFallback(awImg, awImg.dataset.fallbackPng, function () {
            awImg.style.display = "none";
          });
        }
      })();

      let state = null;
      let isLocked = false;
      let hasStarted = false;
      let pendingGraduateMember = null;
      let latestResultDataUrl = "";

      const el = {
        soundToggleBtn: document.getElementById("soundToggleBtn"),
        rosterOpenBtn: document.getElementById("rosterOpenBtn"),
        memberStatBtn: document.getElementById("memberStatBtn"),
        rosterModal: document.getElementById("rosterModal"),
        rosterCloseBtn: document.getElementById("rosterCloseBtn"),
        rosterSummary: document.getElementById("rosterSummary"),
        rosterNote: document.getElementById("rosterNote"),
        gradConfirmBox: document.getElementById("gradConfirmBox"),
        gradConfirmText: document.getElementById("gradConfirmText"),
        gradCancelBtn: document.getElementById("gradCancelBtn"),
        gradConfirmBtn: document.getElementById("gradConfirmBtn"),
        activeRosterList: document.getElementById("activeRosterList"),
        formerSection: document.getElementById("formerSection"),
        formerRosterBody: document.getElementById("formerRosterBody"),
        helpOpenBtn: document.getElementById("helpOpenBtn"),
        helpCloseBtn: document.getElementById("helpCloseBtn"),
        helpModal: document.getElementById("helpModal"),
        statYear: document.getElementById("statYear"),
        statTenure: document.getElementById("statTenure"),
        statFans: document.getElementById("statFans"),
        statSlump: document.getElementById("statSlump"),
        statUnity: document.getElementById("statUnity"),
        statRisk: document.getElementById("statRisk"),
        unityBar: document.getElementById("unityBar"),
        statMembers: document.getElementById("statMembers"),
        statAge: document.getElementById("statAge"),
        statAbilityMeta: document.getElementById("statAbilityMeta"),
        eventCard: document.getElementById("eventCard"),
        eventCategory: document.getElementById("eventCategory"),
        eventYearTag: document.getElementById("eventYearTag"),
        eventTitle: document.getElementById("eventTitle"),
        eventSpotlight: document.getElementById("eventSpotlight"),
        eventDesc: document.getElementById("eventDesc"),
        choicesContainer: document.getElementById("choicesContainer"),
        scoutContainer: document.getElementById("scoutContainer"),
        outcomeCard: document.getElementById("outcomeCard"),
        outcomeCategory: document.getElementById("outcomeCategory"),
        outcomeYearTag: document.getElementById("outcomeYearTag"),
        outcomeBox: document.getElementById("outcomeBox"),
        outcomeHeadline: document.getElementById("outcomeHeadline"),
        outcomeText: document.getElementById("outcomeText"),
        awakeningBox: document.getElementById("awakeningBox"),
        awakeningAvatar: document.getElementById("awakeningAvatar"),
        awakeningTitle: document.getElementById("awakeningTitle"),
        awakeningDesc: document.getElementById("awakeningDesc"),
        deltaFans: document.getElementById("deltaFans"),
        deltaFansSub: document.getElementById("deltaFansSub"),
        deltaUnity: document.getElementById("deltaUnity"),
        deltaUnitySub: document.getElementById("deltaUnitySub"),
        memberStrip: document.getElementById("memberStrip"),
        outcomeNotice: document.getElementById("outcomeNotice"),
        nextYearBtn: document.getElementById("nextYearBtn"),
        endCard: document.getElementById("endCard"),
        endRank: document.getElementById("endRank"),
        endTitle: document.getElementById("endTitle"),
        endReason: document.getElementById("endReason"),
        endFans: document.getElementById("endFans"),
        endPeakFans: document.getElementById("endPeakFans"),
        endPeriod: document.getElementById("endPeriod"),
        endBest: document.getElementById("endBest"),
        resultPreviewImg: document.getElementById("resultPreviewImg"),
        shareXBtn: document.getElementById("shareXBtn"),
        saveImgBtn: document.getElementById("saveImgBtn"),
        shareFeedback: document.getElementById("shareFeedback"),
        historyList: document.getElementById("historyList"),
        restartBtn: document.getElementById("restartBtn")
      };

      function formatNumber(n) { return Math.round(n).toLocaleString("ja-JP"); }
      function formatSigned(n, unit) {
        const rounded = Math.round(n);
        if (rounded > 0) return "+" + formatNumber(rounded) + unit;
        if (rounded < 0) return formatNumber(rounded) + unit;
        return "0" + unit;
      }
      function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }
      function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

      // メンバーごとの隠し成長・衰退ペース（プレイヤーには一切表示しない）
      function rollHiddenGrowthProfile(archetypeId) {
        let growthBase;
        if (archetypeId === "gem") growthBase = randInt(4, 8);
        else if (archetypeId === "skill") growthBase = randInt(2, 6);
        else growthBase = randInt(2, 8);
        return {
          growthPace: growthBase,
          declinePace: randInt(2, 7)
        };
      }

      function getAverageAge(members) {
        if (!members.length) return 0;
        return members.reduce(function (acc, m) { return acc + m.age; }, 0) / members.length;
      }
      function getAverageAbility(members) {
        if (!members.length) return 0;
        return members.reduce(function (acc, m) { return acc + m.ability; }, 0) / members.length;
      }
      function getAgeGrowthMultiplier(avgAge) {
        if (avgAge <= 22.0) return 1.0;
        return clamp(1.0 - (avgAge - 22.0) * 0.13, 0.32, 1.0);
      }
      function getAbilityGrowthMultiplier(avgAbility) {
        if (!avgAbility) return 1.0;
        return clamp(1.0 + (avgAbility - 55) * 0.014, 0.55, 1.65);
      }
      function getOldestMembers(members, count) {
        return members.slice().sort(function (a, b) {
          if (b.age !== a.age) return b.age - a.age;
          return a.joinedYear - b.joinedYear;
        }).slice(0, count);
      }
      function getOldestMember(members) { return getOldestMembers(members, 1)[0] || null; }
      function getYoungestMember(members) {
        if (!members.length) return null;
        return members.slice().sort(function (a, b) {
          if (a.age !== b.age) return a.age - b.age;
          return b.joinedYear - a.joinedYear;
        })[0];
      }
      function getMaxAge(members) {
        const oldest = getOldestMember(members);
        return oldest ? oldest.age : 0;
      }
      function sortMembers(members) {
        members.sort(function (a, b) {
          if (a.gen !== b.gen) return a.gen - b.gen;
          return b.age - a.age;
        });
      }
      function loadBestFans() {
        try {
          const parsed = parseInt(window.localStorage.getItem(STORAGE_KEY), 10);
          return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
        } catch (e) { return 0; }
      }
      function saveBestFans(value) {
        try {
          if (value > loadBestFans()) window.localStorage.setItem(STORAGE_KEY, String(Math.round(value)));
        } catch (e) {}
      }
      function rollSuccess(baseChance) {
        const finalChance = clamp(baseChance + (state.unity - 60) * 0.004, 0.12, 0.94);
        return Math.random() < finalChance;
      }
      function pickUnusedName(extraExcluded) {
        const excluded = state.usedNames.concat(extraExcluded || []);
        const available = CANDIDATE_NAMES.filter(function (name) { return excluded.indexOf(name) === -1; });
        if (available.length > 0) return available[randInt(0, available.length - 1)];
        for (let i = 0; i < 40; i++) {
          const cand = EXTRA_LAST_NAMES[randInt(0, EXTRA_LAST_NAMES.length - 1)] + " " + EXTRA_FIRST_NAMES[randInt(0, EXTRA_FIRST_NAMES.length - 1)];
          if (excluded.indexOf(cand) === -1) return cand;
        }
        return "新星 メンバー" + (excluded.length + 1);
      }

      function addMembersFromCandidates(selectedCandidates) {
        if (!selectedCandidates.length) return [];
        state.nextGen += 1;
        const gen = state.nextGen;
        const added = [];
        selectedCandidates.forEach(function (cand) {
          if (state.members.length < MAX_MEMBERS) {
            const member = {
              name: cand.name, age: cand.age, joinedYear: state.year, gen: gen,
              role: cand.role, ability: cand.ability,
              growthPace: cand.growthPace, declinePace: cand.declinePace,
              awakened: false, visual: cand.visual
            };
            state.members.push(member);
            if (state.usedNames.indexOf(cand.name) === -1) state.usedNames.push(cand.name);
            added.push(member);
          }
        });
        sortMembers(state.members);
        return added;
      }

      function addQuickYoungMembers(count) {
        const added = [];
        let genAssigned = null;
        for (let i = 0; i < count; i++) {
          if (state.members.length < MAX_MEMBERS) {
            if (genAssigned === null) { state.nextGen += 1; genAssigned = state.nextGen; }
            const name = pickUnusedName();
            state.usedNames.push(name);
            const hiddenProfile = rollHiddenGrowthProfile("gem");
            const member = {
              name: name, age: randInt(16, 18), joinedYear: state.year, gen: genAssigned,
              role: ROLES[randInt(0, ROLES.length - 1)], ability: randInt(36, 50),
              growthPace: hiddenProfile.growthPace, declinePace: hiddenProfile.declinePace,
              awakened: false, visual: generateVisualFromSeed(name + "_" + state.year + "_" + i)
            };
            state.members.push(member);
            added.push(member);
          }
        }
        sortMembers(state.members);
        return added;
      }

      function removeMember(target, reasonLabel, isAlert) {
        if (!target) return null;
        const idx = state.members.indexOf(target);
        if (idx === -1) return null;
        const removed = state.members.splice(idx, 1)[0];
        state.former.push({
          name: removed.name, age: removed.age, ability: removed.ability,
          joinedYear: removed.joinedYear, leftYear: state.year, gen: removed.gen,
          reason: reasonLabel, isAlert: Boolean(isAlert), visual: removed.visual
        });
        if (removed.role === "リーダー" && state.members.length > 0) {
          const nextLeader = getOldestMember(state.members);
          if (nextLeader) nextLeader.role = "リーダー";
        }
        sortMembers(state.members);
        return removed;
      }

      function removeMultipleMembers(targets, reasonLabel, isAlert) {
        const removedList = [];
        targets.slice().forEach(function (t) {
          const r = removeMember(t, reasonLabel, isAlert);
          if (r) removedList.push(r);
        });
        return removedList;
      }

      function graduateOldest() {
        if (state.members.length <= 1) return null;
        return removeMember(getOldestMember(state.members), "円満卒業", false);
      }

      function dismissMember(target) {
        if (!target) return null;
        return removeMember(target, "契約解除", true);
      }

      function formatMemberListBrief(list) {
        return list.map(function (m) { return m.name + "（" + m.age + "歳）"; }).join("・");
      }

      function pickTwoDistinctMembers() {
        if (state.members.length < 2) return [state.members[0] || null, null];
        const pool = state.members.slice();
        const first = pool.splice(randInt(0, pool.length - 1), 1)[0];
        return [first, pool[randInt(0, pool.length - 1)]];
      }

      function generateScoutCandidates(config) {
        const count = config.candidateCount || 4;
        const pickedNames = [];
        const candidates = [];
        const archetypePool = config.archetypes && config.archetypes.length
          ? config.archetypes : CANDIDATE_ARCHETYPES.map(function (a) { return a.id; });
        for (let i = 0; i < count; i++) {
          const name = pickUnusedName(pickedNames);
          pickedNames.push(name);
          const archId = archetypePool[randInt(0, archetypePool.length - 1)];
          const arch = CANDIDATE_ARCHETYPES.find(function (a) { return a.id === archId; }) || CANDIDATE_ARCHETYPES[0];
          const hiddenProfile = rollHiddenGrowthProfile(arch.id);
          candidates.push({
            id: "cand_" + i,
            name: name,
            age: randInt(config.ageMin, config.ageMax),
            role: ROLES[randInt(0, ROLES.length - 1)],
            ability: randInt(arch.abilityMin, arch.abilityMax),
            growthPace: hiddenProfile.growthPace,
            declinePace: hiddenProfile.declinePace,
            archetype: arch,
            visual: generateVisualFromSeed(name + "_" + state.year + "_" + i)
          });
        }
        return candidates;
      }

      function getScandalRiskLabel(unity) {
        if (unity >= 75) return { text: "不祥事リスク：低", warn: false };
        if (unity >= 55) return { text: "不祥事リスク：標準", warn: false };
        if (unity >= 38) return { text: "不祥事リスク：高", warn: true };
        return { text: "不祥事リスク：極めて高い", warn: true };
      }

      // 選択後に低確率で発生する覚醒イベント（発生までプレイヤーには伏せる）
      function tryTriggerAwakening() {
        if (state.pendingEnd || !state.members.length) return null;
        const eligible = state.members.filter(function (m) {
          return m.age <= GROWTH_MAX_AGE && m.ability <= AWAKEN_MAX_ABILITY && !m.awakened;
        });
        if (!eligible.length || Math.random() >= AWAKEN_CHANCE) return null;
        const target = eligible[randInt(0, eligible.length - 1)];
        const before = target.ability;
        const gain = randInt(24, 34);
        target.ability = clamp(before + gain, ABILITY_MIN, ABILITY_MAX);
        target.awakened = true;
        return { member: target, before: before, after: target.ability, gain: target.ability - before };
      }

      const ALL_MARRIAGE_EVENT = {
        id: "all_marriage_dissolution",
        category: "将来と解散の協議",
        isAlert: true,
        isSpecial: true,
        title: "メンバー全員が結婚と将来を語り合い解散を提案",
        desc: function (s) {
          return GROUP_NAME + "の平均年齢は" + getAverageAge(s.members).toFixed(1) + "歳に達した。全員が結婚や第二の人生を真剣に考え始めており、「最高の思い出のまま全員で解散したい」という申し出が届いている。";
        },
        choices: [
          {
            title: "全員の幸せを祝福し、ファイナルライブで円満解散する",
            hint: "結果：惜しまれながら解散し、これまでの実績が最終結果となる",
            resolve: function (s) {
              return {
                isBad: false, headline: "涙と笑顔に包まれたラストステージ",
                text: "全国のファンが駆けつけた解散公演は大成功を収め、メンバー全員がそれぞれの新しい人生へと旅立った。",
                fanDelta: Math.round(s.fans * 0.08 + 200), unityDelta: 10,
                memberNote: "全員が結婚・新生活を見据えて円満に活動終了。",
                triggerEnd: {
                  title: "メンバー全員の結婚・将来を見据えた円満解散",
                  reason: "平均年齢が25歳を超え、全員が結婚や新たな人生を歩む決断を下したため、" + GROUP_NAME + "は惜しまれつつ幕を下ろした。"
                }
              };
            }
          },
          {
            title: "もう1年だけ走り抜けてほしいと必死に説得する",
            hint: "リターン：成功すれば解散を先送り ／ リスク：団結力が大きく低下し、失敗すれば即解散",
            resolve: function (s) {
              if (rollSuccess(0.46)) {
                return {
                  isBad: true, headline: "苦渋の同意で1年間の活動延長が決定",
                  text: "熱意ある説得に全員が応じてくれたが、人生設計を先延ばしにした負担から団結力は大きく揺らいだ。",
                  fanDelta: Math.round(s.fans * 0.06), unityDelta: -18,
                  memberNote: "現体制で活動を1年延長（若返りが急務）。"
                };
              }
              return {
                isBad: true, headline: "全員の意思は固く解散が決定",
                text: "これ以上の先送りは難しいというメンバーの思いが覆らず、" + GROUP_NAME + "の解散が正式に決まった。",
                fanDelta: 0, unityDelta: -8, memberNote: "協議の末、グループ解散が決定。",
                triggerEnd: {
                  title: "メンバー全員の結婚・将来を見据えた解散",
                  reason: "説得を試みたものの全員の新しい人生への決意は固く、" + GROUP_NAME + "の活動終了が決定した。"
                }
              };
            }
          },
          {
            title: "年長組の結婚卒業と若返り方針を約束し存続を図る",
            hint: "リターン：3名以上在籍なら成功時に年長2名が卒業し存続 ／ リスク：失敗や人数不足時は解散",
            resolve: function (s) {
              if (s.members.length >= 3 && rollSuccess(0.58)) {
                const grads = removeMultipleMembers(getOldestMembers(s.members, 2), "結婚・卒業", false);
                return {
                  isBad: false, headline: "年長組の門出と次世代へのバトンタッチが成立",
                  text: formatMemberListBrief(grads) + "が結婚を見据えて卒業し、残るメンバーで" + GROUP_NAME + "の看板を守り抜く決断が下された。",
                  fanDelta: Math.round(s.fans * 0.08 + 200), unityDelta: -10,
                  memberNote: "同時卒業：" + formatMemberListBrief(grads) + "。"
                };
              }
              return {
                isBad: true, headline: "体制維持の目処が立たず全員で解散を決断",
                text: "メンバーの人数や気持ちの面で存続案はまとまらず、全員そろって" + GROUP_NAME + "の幕を引くことになった。",
                fanDelta: 0, unityDelta: -6, memberNote: "存続案は不成立となり解散が決定。",
                triggerEnd: {
                  title: "メンバー全員の結婚・将来を見据えた円満解散",
                  reason: "体制刷新の合意に至らず、メンバー全員の新たな門出を優先して" + GROUP_NAME + "は解散した。"
                }
              };
            }
          }
        ]
      };

      const EVENTS = [
        {
          id: "scout_national", category: "スカウト", isScout: true, isAlert: false,
          title: "全国規模の新メンバーオーディション",
          desc: GROUP_NAME + "の次世代を担う候補者4名が最終審査に残った。誰を何人合格させるか、能力値・話題性・団結力のバランスを見極めて決断しよう。",
          condition: function (s) { return s.members.length < MAX_MEMBERS; },
          scoutConfig: {
            candidateCount: 4, ageMin: 15, ageMax: 19,
            archetypes: ["star", "buzz", "skill", "harmony", "gem"],
            scaleBonus: 1.15, crowdPenaltyPerExtra: 4, unityOffset: -1,
            skipText: "応募者の質を見極めた結果、今回は全員見送りとした。現メンバーの結束は強まったが、若返りの機会は見送られた。"
          }
        },
        {
          id: "scout_regional", category: "スカウト", isScout: true, isAlert: false,
          title: "地方都市での原石発掘スカウト",
          desc: "全国各地を回って見つけた将来有望な若手4名と最終面談を行った。まだ荒削りだが若返りと今後の活躍に期待がかかる。合格者と人数を選ぼう。",
          condition: function (s) { return s.members.length < MAX_MEMBERS; },
          scoutConfig: {
            candidateCount: 4, ageMin: 15, ageMax: 18,
            archetypes: ["gem", "harmony", "gem", "skill", "star"],
            scaleBonus: 0.95, crowdPenaltyPerExtra: 3, unityOffset: 2,
            skipText: "今回は無理に採用せず見送りとした。移動負担も最小限で済み、現メンバーの安心感につながった。"
          }
        },
        {
          id: "scout_pro", category: "スカウト", isScout: true, isAlert: false,
          title: "即戦力・他ジャンルからの特別スカウト",
          desc: "舞台女優や元ダンス講師、他事務所経験者など実績ある3名が" + GROUP_NAME + "入りを志望している。即効性は高いが摩擦も生じやすい。合格者を選ぼう。",
          condition: function (s) { return s.members.length < MAX_MEMBERS; },
          scoutConfig: {
            candidateCount: 3, ageMin: 17, ageMax: 21,
            archetypes: ["skill", "star", "buzz"],
            scaleBonus: 1.25, crowdPenaltyPerExtra: 5, unityOffset: -3,
            skipText: "即戦力の合流による空気の変化を懸念し、今回は採用を見送った。現体制への信頼は高まった。"
          }
        },
        {
          id: "scout_trainee", category: "スカウト", isScout: true, isAlert: false,
          title: "事務所研修生からの昇格選考",
          desc: "日頃からレッスンを積んできた研修生4名が昇格候補に挙がっている。すでに顔見知りのため団結力への悪影響は小さい。誰を昇格させるか選ぼう。",
          condition: function (s) { return s.members.length < MAX_MEMBERS; },
          scoutConfig: {
            candidateCount: 4, ageMin: 15, ageMax: 19,
            archetypes: ["harmony", "gem", "skill", "harmony"],
            scaleBonus: 0.88, crowdPenaltyPerExtra: 2, unityOffset: 3,
            skipText: "研修生にはもう1年基礎を磨くよう伝えた。現メンバーの体制は維持され、団結力が穏やかに高まった。"
          }
        },
        {
          id: "multi_leave_marriage_life", category: "世代交代・進路", isAlert: true, isMultiLeave: true, spotlight: "group",
          title: "複数メンバーから結婚・一般生活への同時脱退申し出",
          desc: function (s) {
            const names = formatMemberListBrief(s.eventGroupTargets || []);
            return names + "の" + (s.eventGroupTargets ? s.eventGroupTargets.length : 2) + "名から、「結婚や一般生活に戻るため、同じタイミングで卒業したい」と申し出があった。一度に複数名が抜ける衝撃をどう受け止めるか判断が迫られる。";
          },
          condition: function (s) { return s.members.length >= 3 && (s.year >= START_YEAR + 1 || getMaxAge(s.members) >= 22); },
          choices: [
            {
              title: "全員の新たな門出を祝福し、盛大な合同卒業公演を行う",
              hint: "結果：対象全員が同時卒業（大幅な若返り・好感度維持） ／ リスク：ファン増加は控えめ",
              resolve: function (s) {
                const removed = removeMultipleMembers(s.eventGroupTargets || [], "結婚・一般転向", false);
                return {
                  isBad: false, headline: "温かな拍手に送られた合同卒業公演",
                  text: formatMemberListBrief(removed) + "の人生の節目を誠実に送り出した姿勢が支持され、残るメンバーの結束も保たれた。",
                  fanDelta: Math.round(s.fans * 0.08 + 200), unityDelta: 4,
                  memberNote: "同時脱退：" + formatMemberListBrief(removed) + "。"
                };
              }
            },
            {
              title: "1名だけでも残るよう粘り強く個別面談を行う",
              hint: "リターン：成功すれば離脱を1名に留める ／ リスク：団結力低下・失敗時は全員脱退＋不信感",
              resolve: function (s) {
                const targets = (s.eventGroupTargets || []).slice();
                if (targets.length >= 2 && rollSuccess(0.54)) {
                  const leaving = targets.slice(0, targets.length - 1);
                  const staying = targets[targets.length - 1];
                  const removed = removeMultipleMembers(leaving, "結婚・一般転向", false);
                  return {
                    isBad: false, headline: "説得の末、" + staying.name + "の残留が決定",
                    text: formatMemberListBrief(removed) + "を送り出しつつも、" + staying.name + "の残留を取り付けた。ただし現場には重苦しい空気が残った。",
                    fanDelta: Math.round(s.fans * 0.11 + 300), unityDelta: -10,
                    memberNote: "脱退：" + formatMemberListBrief(removed) + " ／ 残留：" + staying.name + "。"
                  };
                }
                const removed = removeMultipleMembers(targets, "結婚・一般転向", false);
                return {
                  isBad: true, headline: "説得は実らず全員が同時脱退",
                  text: "引き留めが裏目に出て溝が生まれ、対象メンバー全員が離脱。ファンの動揺も広がった。",
                  fanDelta: Math.round(-s.fans * 0.08 - 150), unityDelta: -14,
                  memberNote: "同時脱退：" + formatMemberListBrief(removed) + "。"
                };
              }
            },
            {
              title: "全員を送り出し、急ぎ若手1名を補充して新体制を打ち出す",
              hint: "リターン：世代交代を一気に進め話題性を確保 ／ リスク：急な変化で団結力が低下",
              resolve: function (s) {
                const removed = removeMultipleMembers(s.eventGroupTargets || [], "結婚・一般転向", false);
                const added = addQuickYoungMembers(1);
                return {
                  isBad: false, headline: "大きな別れと新メンバー合流で体制刷新",
                  text: "大幅な入れ替えに戸惑いの声もあったが、若返りによる新章突入が注目を集めた。",
                  fanDelta: Math.round(s.fans * 0.15 + 450), unityDelta: -8,
                  memberNote: "同時脱退：" + formatMemberListBrief(removed) + (added.length ? " ／ 新加入：" + formatMemberListBrief(added) + "。" : "。")
                };
              }
            }
          ]
        },
        {
          id: "multi_leave_career", category: "世代交代・進路", isAlert: true, isMultiLeave: true, spotlight: "group",
          title: "複数メンバーの一般就職・留学に伴う同時退所相談",
          desc: function (s) {
            return formatMemberListBrief(s.eventGroupTargets || []) + "が「語学留学や一般企業への就職に挑戦したい」と同時期の脱退を相談してきた。将来のキャリアを尊重するか、活動との両立を模索するかが問われる。";
          },
          condition: function (s) { return s.members.length >= 3 && s.year >= START_YEAR + 2; },
          choices: [
            {
              title: "セカンドキャリアを応援し全員を気持ちよく送り出す",
              hint: "結果：対象全員が同時卒業 ／ 団結力と企業・世間からの好感度が上昇",
              resolve: function (s) {
                const removed = removeMultipleMembers(s.eventGroupTargets || [], "進路変更・卒業", false);
                return {
                  isBad: false, headline: "メンバーの人生を尊重する姿勢が称賛された",
                  text: "芸能界の外へ羽ばたくメンバーを後押しした対応が評価され、グループへの信頼感が深まった。",
                  fanDelta: Math.round(s.fans * 0.09 + 250), unityDelta: 8,
                  memberNote: "同時卒業：" + formatMemberListBrief(removed) + "。"
                };
              }
            },
            {
              title: "学業・就職準備と並行できる限定参加枠を提案する",
              hint: "リターン：成功すれば全員残留 ／ リスク：不成立なら全員同時脱退・負担増で団結力減",
              resolve: function (s) {
                const targets = (s.eventGroupTargets || []).slice();
                if (rollSuccess(0.52)) {
                  return {
                    isBad: false, headline: "柔軟な活動形態で離脱を回避",
                    text: "スケジュール調整の工夫により全員の残留が実現したが、他メンバーへの負担増から団結力はわずかに低下した。",
                    fanDelta: Math.round(s.fans * 0.14 + 350), unityDelta: -8,
                    memberNote: "全員が限定参加体制で残留。"
                  };
                }
                const removed = removeMultipleMembers(targets, "進路変更・卒業", false);
                return {
                  isBad: true, headline: "両立は困難との結論で全員が同時脱退",
                  text: "調整がまとまらず全員が退所。発表の遅れもあってファン数が伸び悩んだ。",
                  fanDelta: Math.round(-s.fans * 0.06), unityDelta: -10,
                  memberNote: "同時脱退：" + formatMemberListBrief(removed) + "。"
                };
              }
            },
            {
              title: "半年間の猶予を頼み、卒業シングルで話題を作る",
              hint: "リターン：対象全員卒業と引き換えにファン大幅増 ／ リスク：過密日程で団結力低下",
              resolve: function (s) {
                const removed = removeMultipleMembers(s.eventGroupTargets || [], "進路変更・卒業", false);
                return {
                  isBad: false, headline: "卒業記念シングルが大きな反響を呼んだ",
                  text: "有終の美を飾る楽曲がヒットしてファンは増えたが、別れの寂しさと疲労が残った。",
                  fanDelta: Math.round(s.fans * 0.22 + 700), unityDelta: -6,
                  memberNote: "記念作後に同時卒業：" + formatMemberListBrief(removed) + "。"
                };
              }
            }
          ]
        },
        {
          id: "trouble_position", category: "メンバートラブル", isAlert: true, isTrouble: true, spotlight: "pair",
          title: "立ち位置と歌割りを巡る激しい口論",
          desc: function (s) {
            const a = s.eventSubject ? s.eventSubject.name : "メンバーA";
            const b = s.eventSubject2 ? s.eventSubject2.name : "メンバーB";
            return "新曲リハーサル中に" + a + "と" + b + "がセンター周辺の立ち位置と歌割りを巡って激しく衝突。練習が中断し、現場に張り詰めた空気が流れている。";
          },
          condition: function (s) { return s.members.length >= 2; },
          choices: [
            {
              title: "練習を一時止め、双方の言い分を全員の前で整理する",
              hint: "リターン：わだかまり解消で団結力回復 ／ リスク：制作遅れでファン増は控えめ",
              resolve: function (s) {
                if (rollSuccess(0.70)) {
                  return {
                    isBad: false, headline: "雨降って地固まる・本音の対話が奏功",
                    text: "互いのプロ意識を認め合ったことで関係が修復され、ステージの完成度も高まった。",
                    fanDelta: Math.round(s.fans * 0.12 + 300), unityDelta: 12, memberNote: "メンバー間の対立を解消。"
                  };
                }
                return {
                  isBad: true, headline: "議論が平行線をたどりしこりが残った",
                  text: "一時的に場は収まったものの、完全な和解には至らずぎこちなさが残った。",
                  fanDelta: Math.round(s.fans * 0.03), unityDelta: -6, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "実力本位のオーディション形式で歌割りを再決定する",
              hint: "リターン：パフォーマンス向上でファン増 ／ リスク：敗者側の不満で団結力低下",
              resolve: function (s) {
                return {
                  isBad: false, headline: "切磋琢磨が楽曲の質を押し上げた",
                  text: "納得のいくクオリティでファン数は伸びたが、競争の激化で団結力はやや落ちた。",
                  fanDelta: Math.round(s.fans * 0.24 + 650), unityDelta: -10, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "2人をあえてペアユニットに組み化学反応を狙う",
              hint: "リターン：成功すれば話題性でファン・団結力ともに大幅増 ／ リスク：決裂すると大減点",
              resolve: function (s) {
                const a = s.eventSubject ? s.eventSubject.name : "メンバーA";
                const b = s.eventSubject2 ? s.eventSubject2.name : "メンバーB";
                if (rollSuccess(0.52)) {
                  return {
                    isBad: false, headline: "ライバル同士の共演が圧巻の名演に",
                    text: a + "と" + b + "の緊張感あふれる掛け合いが話題となり、ファンも結束も大きく伸びた。",
                    fanDelta: Math.round(s.fans * 0.30 + 950), unityDelta: 10, memberNote: "対立した2人が好敵手として和解。"
                  };
                }
                return {
                  isBad: true, headline: "息が合わず不協和音が表に出てしまった",
                  text: "本番でもぎこちなさが隠せず、不仲の噂と内部の亀裂が深まってしまった。",
                  fanDelta: Math.round(-s.fans * 0.10 - 150), unityDelta: -18, memberNote: "メンバー間の不和が悪化。"
                };
              }
            }
          ]
        },
        {
          id: "trouble_generation", category: "メンバートラブル", isAlert: true, isTrouble: true, spotlight: "oldYoung",
          title: "先輩と若手の指導方針を巡る対立",
          desc: function (s) {
            const oldM = getOldestMember(s.members);
            const youngM = getYoungestMember(s.members);
            const a = oldM ? oldM.name : "先輩メンバー";
            const b = youngM && youngM !== oldM ? youngM.name : "若手メンバー";
            return "厳しいレッスンを重視する" + a + "と、伸び伸びとした表現を求める" + b + "の間で世代間の溝が表面化した。周囲も二派に分かれ始めている。";
          },
          condition: function (s) { return s.members.length >= 3 && (getMaxAge(s.members) - (getYoungestMember(s.members) ? getYoungestMember(s.members).age : 0)) >= 2; },
          choices: [
            {
              title: "外部の専門トレーナーを入れ指導役を分離する",
              hint: "リターン：対立構造を解消し団結力と実力を両立 ／ リスク：即効的な話題性は控えめ",
              resolve: function (s) {
                return {
                  isBad: false, headline: "客観的な指導体制で空気が一変",
                  text: "メンバー同士で注意し合う負担がなくなり、風通しの良さとパフォーマンスが同時に改善した。",
                  fanDelta: Math.round(s.fans * 0.15 + 420), unityDelta: 12, memberNote: "世代間の摩擦が緩和。"
                };
              }
            },
            {
              title: "先輩メンバーの規律方針を全面的に支持する",
              hint: "リターン：統率の取れた舞台でファン増 ／ リスク：若手側の萎縮で団結力が低下",
              resolve: function (s) {
                return {
                  isBad: false, headline: "規律あるステージが評価されたが現場は緊張",
                  text: "パフォーマンスの精度は上がったものの、若手メンバーの間に不満がくすぶり始めた。",
                  fanDelta: Math.round(s.fans * 0.20 + 550), unityDelta: -12, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "若手の意見を取り入れ自由度の高い企画を任せる",
              hint: "リターン：当たれば新層開拓でファン大幅増 ／ リスク：先輩の反発や不発リスクあり",
              resolve: function (s) {
                if (rollSuccess(0.58)) {
                  return {
                    isBad: false, headline: "若手の感性が新しい風を吹き込んだ",
                    text: "斬新なアイデアがSNSで広く支持され、先輩メンバーも若手の実力を認める形となった。",
                    fanDelta: Math.round(s.fans * 0.28 + 850), unityDelta: 6, memberNote: "世代を超えた協力関係が構築された。"
                  };
                }
                return {
                  isBad: true, headline: "企画がまとまらず先輩側の不信感が強まった",
                  text: "準備不足が露呈してしまい、責任の所在を巡ってさらに溝が深まった。",
                  fanDelta: Math.round(-s.fans * 0.06), unityDelta: -14, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "trouble_backstage", category: "メンバートラブル", isAlert: true, isTrouble: true, spotlight: "pair",
          title: "楽屋での私物トラブルと相互不信",
          desc: function (s) {
            const a = s.eventSubject ? s.eventSubject.name : "メンバーA";
            const b = s.eventSubject2 ? s.eventSubject2.name : "メンバーB";
            return "楽屋で私物の破損と陰口の噂が重なり、" + a + "と" + b + "が口もきかない状態に陥った。このままではライブのMCや収録にも悪影響が出る。";
          },
          condition: function (s) { return s.members.length >= 2; },
          choices: [
            {
              title: "マネージャーが仲介し事実確認と謝罪の場を設ける",
              hint: "リターン：誤解が解ければ団結力が回復 ／ リスク：調整に時間を取られファン増は鈍い",
              resolve: function (s) {
                if (rollSuccess(0.68)) {
                  return {
                    isBad: false, headline: "誤解が解けて楽屋の笑顔が戻った",
                    text: "第三者の聞き取りで勘違いが明らかになり、互いに謝罪して関係を取り戻した。",
                    fanDelta: Math.round(s.fans * 0.08 + 200), unityDelta: 14, memberNote: "楽屋トラブルを円満解決。"
                  };
                }
                return {
                  isBad: true, headline: "感情的なしこりが完全には拭えなかった",
                  text: "事実関係は整理できたものの、一度壊れた信頼の修復には時間がかかりそうだ。",
                  fanDelta: Math.round(s.fans * 0.02), unityDelta: -8, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "仕事と私情を切り分けるよう厳しく通達する",
              hint: "リターン：対外活動への影響を最小限に抑える ／ リスク：内部の冷え込みで団結力低下",
              resolve: function (s) {
                return {
                  isBad: false, headline: "表面上はプロとして活動を継続",
                  text: "スケジュールは滞りなくこなしてファンを増やしたが、舞台裏の空気は冷え切ったままだ。",
                  fanDelta: Math.round(s.fans * 0.16 + 400), unityDelta: -12, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "原因となった当事者へ厳重処分を科し規律を正す",
              hint: "リターン：規律回復 ／ リスク：反発を招くと一発契約解除や団結力急落の恐れ",
              resolve: function (s) {
                if (rollSuccess(0.50)) {
                  return {
                    isBad: false, headline: "けじめをつけたことで秩序が戻った",
                    text: "ルールを再徹底したことで他のメンバーも安心し、落ち着いた活動を取り戻した。",
                    fanDelta: Math.round(s.fans * 0.10 + 250), unityDelta: 6, memberNote: "メンバー構成に変更なし。"
                  };
                }
                const removed = s.members.length >= 2 ? dismissMember(s.eventSubject) : null;
                return {
                  isBad: true, headline: "処分を巡って対立が決定的になり契約解除へ",
                  text: "不満が爆発して活動継続が困難となり、やむなく契約解除という最悪の結末を迎えた。",
                  fanDelta: Math.round(-s.fans * 0.16 - 250), unityDelta: -18,
                  memberNote: removed ? removed.name + "（" + removed.age + "歳）がトラブルの末に契約解除。" : "内部の亀裂が深刻化。"
                };
              }
            }
          ]
        },
        {
          id: "trouble_jealousy", category: "メンバートラブル", isAlert: true, isTrouble: true, spotlight: "pair",
          title: "個人仕事の待遇差を巡るメンバー間の亀裂",
          desc: function (s) {
            const a = s.eventSubject ? s.eventSubject.name : "人気メンバー";
            const b = s.eventSubject2 ? s.eventSubject2.name : "他メンバー";
            return "CMや雑誌の単独仕事が増えた" + a + "に対し、" + b + "から「グループ全体の努力が正当に評価されていない」と不満が噴出した。";
          },
          condition: function (s) { return s.members.length >= 2 && s.year >= START_YEAR + 1; },
          choices: [
            {
              title: "個人仕事の収益配分を見直し全員に還元する制度にする",
              hint: "リターン：団結力が大きく回復 ／ リスク：単独起用の勢いはやや落ち着く",
              resolve: function (s) {
                return {
                  isBad: false, headline: "公平なルール作りが一体感を取り戻した",
                  text: "全員で支え合う意識が芽生え、グループの結束と安定した成長を両立できた。",
                  fanDelta: Math.round(s.fans * 0.14 + 380), unityDelta: 15, memberNote: "待遇面の不満を解消。"
                };
              }
            },
            {
              title: "人気メンバーを前面に出しグループ全体の牽引役にする",
              hint: "リターン：露出増でファン大幅増 ／ リスク：格差不満で団結力が大きく低下",
              resolve: function (s) {
                return {
                  isBad: false, headline: "エースの活躍で認知度が急拡大",
                  text: "新規ファンは大きく増えたが、他メンバーの疎外感が強まり内部バランスが崩れた。",
                  fanDelta: Math.round(s.fans * 0.30 + 950), unityDelta: -16, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "他メンバーにもそれぞれの得意分野で単独企画を立ち上げる",
              hint: "リターン：成功すれば全員の底上げでファン・団結力増 ／ リスク：分散による不発リスク",
              resolve: function (s) {
                if (rollSuccess(0.60)) {
                  return {
                    isBad: false, headline: "多方面の活躍で「箱推し」ファンが増加",
                    text: "それぞれの個性が花開き、グループ全体の層の厚さと結束力が高まった。",
                    fanDelta: Math.round(s.fans * 0.24 + 750), unityDelta: 10, memberNote: "全メンバーのモチベーションが向上。"
                  };
                }
                return {
                  isBad: true, headline: "企画が分散し期待した反響に届かず",
                  text: "運営リソースが足りず中途半端な結果に終わり、不満は解消されなかった。",
                  fanDelta: Math.round(s.fans * 0.03), unityDelta: -6, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "scandal_compliance", category: "スキャンダル対応", isAlert: true, isScandal: true, spotlight: "single",
          title: "重大なコンプライアンス違反の疑惑",
          desc: function (s) {
            const target = s.eventSubject ? s.eventSubject.name : "メンバー";
            return target + "に重大な契約違反および法令抵触の疑いが浮上し、報道各社から問い合わせが殺到している。対応を誤れば" + GROUP_NAME + "全体の存続に関わる。";
          },
          condition: function (s) { return s.year >= START_YEAR + 1 && s.members.length >= 1; },
          choices: [
            {
              title: "事実確認のうえ即時契約解除を発表する",
              hint: "結果：当該メンバーを一発で契約解除 ／ 危機管理が評価されファン減少を最小限に抑える",
              resolve: function (s) {
                const removed = dismissMember(s.eventSubject);
                return {
                  isBad: true, headline: "厳正な処分として即時契約解除を断行",
                  text: "痛みを伴う決断となったが、迅速な処分によりスポンサーと世間の信頼崩壊を食い止めた。残されたメンバーの動揺は大きい。",
                  fanDelta: Math.round(-s.fans * 0.06), unityDelta: -12,
                  memberNote: removed ? removed.name + "（" + removed.age + "歳）を即日契約解除。" : "契約解除を実施。"
                };
              }
            },
            {
              title: "活動停止のうえ社内調査で潔白の立証を試みる",
              hint: "リターン：誤報と証明できれば残留・ファン微増 ／ リスク：事実と判明すると契約解除＋大幅減",
              resolve: function (s) {
                const target = s.eventSubject;
                if (rollSuccess(0.42)) {
                  return {
                    isBad: false, headline: "徹底調査により完全な誤報と判明",
                    text: "第三者を交えた調査で潔白が証明され、報道側が訂正記事を掲載。同情と応援の声が集まった。",
                    fanDelta: Math.round(s.fans * 0.14 + 450), unityDelta: 8,
                    memberNote: (target ? target.name : "当該メンバー") + "の潔白が証明され活動継続。"
                  };
                }
                const removed = dismissMember(target);
                return {
                  isBad: true, headline: "決定的証拠が発覚し一発で契約解除へ",
                  text: "調査の過程で規約違反が動かぬ事実と判明。後手に回った対応も批判され、契約解除と大幅なファン流出を招いた。",
                  fanDelta: Math.round(-s.fans * 0.24 - 400), unityDelta: -18,
                  memberNote: removed ? removed.name + "（" + removed.age + "歳）を契約解除。" : "契約解除を実施。"
                };
              }
            },
            {
              title: "全面的に擁護し法的措置を辞さない構えを見せる",
              hint: "リターン：押し切れば信頼とファン増 ／ リスク：裏付けが出ると強制契約解除＋壊滅的打撃",
              resolve: function (s) {
                const target = s.eventSubject;
                if (rollSuccess(0.28)) {
                  return {
                    isBad: false, headline: "毅然とした反論で疑惑を一蹴",
                    text: "証拠不十分の報道を跳ね返し、メンバーを守り抜いた姿勢が熱烈な支持を集めた。",
                    fanDelta: Math.round(s.fans * 0.20 + 600), unityDelta: 12,
                    memberNote: (target ? target.name : "当該メンバー") + "は現体制のまま活動継続。"
                  };
                }
                const removed = dismissMember(target);
                return {
                  isBad: true, headline: "続報で完全否定が崩壊・即時契約解除に",
                  text: "反論直後に決定的な証拠が公開され世論が激怒。やむなく契約解除に踏み切ったが、信用失墜は深刻だった。",
                  fanDelta: Math.round(-s.fans * 0.36 - 700), unityDelta: -25,
                  memberNote: removed ? removed.name + "（" + removed.age + "歳）を契約解除。" : "契約解除を実施。"
                };
              }
            }
          ]
        },
        {
          id: "scandal_leak", category: "スキャンダル対応", isAlert: true, isScandal: true, spotlight: "single",
          title: "未発表楽曲と内部情報の外部流出",
          desc: function (s) {
            const target = s.eventSubject ? s.eventSubject.name : "メンバー";
            return "発売前の新曲データと社内資料がネット上に流出した。調査の結果、" + target + "の私用端末からの流出が強く疑われている。";
          },
          condition: function (s) { return s.year >= START_YEAR + 1 && s.members.length >= 1; },
          choices: [
            {
              title: "重大な守秘義務違反として一発で契約解除する",
              hint: "結果：当該メンバーを契約解除 ／ 取引先との信用を維持しダメージを抑える",
              resolve: function (s) {
                const removed = dismissMember(s.eventSubject);
                return {
                  isBad: true, headline: "守秘義務違反を重く見て契約解除を決定",
                  text: "厳しい処分に驚きの声も上がったが、レコード会社や関係各所からの信用は維持された。",
                  fanDelta: Math.round(-s.fans * 0.08), unityDelta: -14,
                  memberNote: removed ? removed.name + "（" + removed.age + "歳）を契約解除。" : "契約解除を実施。"
                };
              }
            },
            {
              title: "厳重注意と減俸で済ませ、再発防止策を公表する",
              hint: "リターン：メンバーを残せる ／ リスク：意図的流出と判明すると契約解除＋大打撃",
              resolve: function (s) {
                const target = s.eventSubject;
                if (rollSuccess(0.55)) {
                  return {
                    isBad: false, headline: "管理不備として収束・再発防止を徹底",
                    text: "悪意のない過失と説明がつき、謝罪と新曲の前倒し公開でなんとか乗り切った。",
                    fanDelta: Math.round(-s.fans * 0.05), unityDelta: -6,
                    memberNote: (target ? target.name : "当該メンバー") + "は厳重注意のうえ残留。"
                  };
                }
                const removed = dismissMember(target);
                return {
                  isBad: true, headline: "私的な持ち出しが発覚し契約解除に発展",
                  text: "処分発表後に悪質なやり取りが露見。結果的に契約解除となり、甘い管理体制にも批判が集まった。",
                  fanDelta: Math.round(-s.fans * 0.25 - 450), unityDelta: -18,
                  memberNote: removed ? removed.name + "（" + removed.age + "歳）を契約解除。" : "契約解除を実施。"
                };
              }
            },
            {
              title: "外部の不正アクセスと見て専門調査に委ねる",
              hint: "リターン：外部犯行なら無傷で同情票 ／ リスク：内部原因なら対応遅延で契約解除",
              resolve: function (s) {
                const target = s.eventSubject;
                if (rollSuccess(0.48)) {
                  return {
                    isBad: false, headline: "第三者による不正侵入が原因と特定",
                    text: "メンバーの潔白が明らかになり、被害を受けたグループへの応援ムードが高まった。",
                    fanDelta: Math.round(s.fans * 0.12 + 350), unityDelta: 6,
                    memberNote: "全員の潔白が確認され現体制を維持。"
                  };
                }
                const removed = dismissMember(target);
                return {
                  isBad: true, headline: "内部関与が裏付けられ契約解除へ",
                  text: "外部のせいにした発表が裏目に出て信頼を損ね、当該メンバーの契約解除を余儀なくされた。",
                  fanDelta: Math.round(-s.fans * 0.28 - 500), unityDelta: -20,
                  memberNote: removed ? removed.name + "（" + removed.age + "歳）を契約解除。" : "契約解除を実施。"
                };
              }
            }
          ]
        },
        {
          id: "scandal_romance", category: "スキャンダル対応", isAlert: true, isScandal: true, spotlight: "single",
          title: "人気メンバーの熱愛報道",
          desc: function (s) {
            const target = s.eventSubject ? s.eventSubject.name : "中心メンバー";
            return "週刊誌に" + GROUP_NAME + "の" + target + "に関する交際疑惑が掲載された。ファンの動揺が広がっており、事務所としての初動対応が信頼を左右する。";
          },
          condition: function (s) { return s.year >= START_YEAR + 1 && s.members.length >= 1; },
          choices: [
            {
              title: "事実を認め誠実に説明の場を設ける",
              hint: "リターン：長期的な信頼と団結力を守る ／ リスク：一時的なファン減少は避けにくい",
              resolve: function (s) {
                const target = s.eventSubject ? s.eventSubject.name : "当該メンバー";
                if (rollSuccess(0.68)) {
                  return {
                    isBad: false, headline: "誠実な姿勢が一定の理解を得た",
                    text: target + "と運営が逃げずに向き合った姿勢が評価され、離反とグループ内の動揺を最小限に抑えた。",
                    fanDelta: Math.round(-s.fans * 0.08), unityDelta: 4, memberNote: "現体制のまま活動を継続。"
                  };
                }
                return {
                  isBad: true, headline: "説明後も反発が長引いた",
                  text: "率直な対応を行ったが、一部ファンの失望が大きく支持が落ち込んだ。",
                  fanDelta: Math.round(-s.fans * 0.18 - 300), unityDelta: -6, memberNote: "現体制のまま活動を継続。"
                };
              }
            },
            {
              title: "全面否定し強硬な声明を出す",
              hint: "リターン：鎮火すればファン減を回避 ／ リスク：続報が出ると契約解除と大幅減の恐れ",
              resolve: function (s) {
                if (rollSuccess(0.44)) {
                  return {
                    isBad: false, headline: "毅然とした対応で騒動を押し切った",
                    text: "続報は出ず、噂は急速に沈静化。かえって話題性がプラスに働き、微増で乗り切った。",
                    fanDelta: Math.round(s.fans * 0.08 + 200), unityDelta: -4, memberNote: "現体制のまま活動を継続。"
                  };
                }
                if (Math.random() < 0.45 && s.members.length >= 2) {
                  const removed = dismissMember(s.eventSubject);
                  return {
                    isBad: true, headline: "虚偽説明が露見し契約解除に発展",
                    text: "続報で明白な証拠が報じられ、事務所への虚偽報告を理由に一発で契約解除となった。",
                    fanDelta: Math.round(-s.fans * 0.30 - 500), unityDelta: -22,
                    memberNote: removed ? removed.name + "（" + removed.age + "歳）を契約解除。" : "契約解除を実施。"
                  };
                }
                return {
                  isBad: true, headline: "続報により信頼が大きく失墜",
                  text: "矛盾を突かれた続報で批判が集中。多くのファンが離れ、メンバー間の不信感も広がった。",
                  fanDelta: Math.round(-s.fans * 0.28 - 450), unityDelta: -18, memberNote: "現体制のまま活動を継続。"
                };
              }
            },
            {
              title: "当該メンバーを一定期間休養させ新体制を強調",
              hint: "リターン：早期の沈静化 ／ リスク：メンバー間のしこりで団結力が低下",
              resolve: function (s) {
                const target = s.eventSubject ? s.eventSubject.name : "当該メンバー";
                return {
                  isBad: true, headline: "騒動は収まったが内部に傷が残った",
                  text: "外部からの批判は比較的早く落ち着いたが、残されたメンバーの負担と溝が深まった。",
                  fanDelta: Math.round(-s.fans * 0.10 - 100), unityDelta: -12,
                  memberNote: target + "は一時休養を経て復帰。"
                };
              }
            }
          ]
        },
        {
          id: "scandal_sns_slip", category: "スキャンダル対応", isAlert: true, isScandal: true, spotlight: "single",
          title: "SNSでの不適切発言が拡散",
          desc: function (s) {
            const target = s.eventSubject ? s.eventSubject.name : "メンバー";
            return target + "の投稿が差別的・不適切と受け止められ、批判の声が急拡大している。沈静化を優先するか、別の話題で押し流すかの判断が必要だ。";
          },
          condition: function (s) { return s.year >= START_YEAR + 1; },
          choices: [
            {
              title: "即日謝罪しSNS運用ガイドラインを刷新する",
              hint: "リターン：被害を最小限に抑える ／ リスク：わずかなファン減と萎縮による団結力微減",
              resolve: function (s) {
                return {
                  isBad: false, headline: "迅速な初動で大事に至らず",
                  text: "早めの謝罪と再発防止策の提示により批判は数日で沈静化し、致命傷を避けられた。",
                  fanDelta: Math.round(-s.fans * 0.05), unityDelta: -4, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "触れずに新曲発表を前倒しして話題を上書きする",
              hint: "リターン：成功すれば逆にファン増 ／ リスク：不誠実と見なされると大幅減",
              resolve: function (s) {
                if (rollSuccess(0.46)) {
                  return {
                    isBad: false, headline: "新曲の話題が批判を完全に上書き",
                    text: "楽曲の完成度が注目を集め、結果的に露出が増えてファンを伸ばすことに成功した。",
                    fanDelta: Math.round(s.fans * 0.20 + 600), unityDelta: -3, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "対応の遅れがさらなる批判を呼んだ",
                  text: "説明を避けた姿勢が反感を買い、新曲プロモーションごと失速してしまった。",
                  fanDelta: Math.round(-s.fans * 0.24 - 400), unityDelta: -14, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "メンバー全員で生配信し本音で向き合う",
              hint: "リターン：成功すれば団結力とファンが増加 ／ リスク：言葉選びを誤ると悪化",
              resolve: function (s) {
                if (rollSuccess(0.62)) {
                  return {
                    isBad: false, headline: "真摯な言葉が支持を取り戻した",
                    text: "互いに支え合う姿が好意的に受け止められ、団結力もファン数もプラスに転じた。",
                    fanDelta: Math.round(s.fans * 0.12 + 350), unityDelta: 10, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "配信での発言が新たな火種になった",
                  text: "緊張から不本意な表現が飛び出し、収束まで時間を要する結果となった。",
                  fanDelta: Math.round(-s.fans * 0.16 - 250), unityDelta: -10, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "scandal_discord", category: "スキャンダル対応", isAlert: true, isScandal: true,
          title: "メンバー不仲説の週刊誌記事",
          desc: "舞台裏での口論を誇張した不仲記事が出回った。事実無根の部分もあるが、ファンの間には不安の声が広がっている。",
          condition: function (s) { return s.year >= START_YEAR + 1; },
          choices: [
            {
              title: "制作の舞台裏を見せる密着映像を公開する",
              hint: "リターン：絆が伝わればファン・団結力増 ／ リスク：ぎこちなさが出ると逆効果",
              resolve: function (s) {
                if (rollSuccess(0.64)) {
                  return {
                    isBad: false, headline: "真剣な姿勢が伝わり好感度が上昇",
                    text: "ぶつかり合いながらも高め合う姿が共感を呼び、不仲説は完全に払拭された。",
                    fanDelta: Math.round(s.fans * 0.20 + 600), unityDelta: 10, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "映像の空気が硬く疑念が深まった",
                  text: "かえって距離感を指摘する声が広がり、グループ内の空気も重くなった。",
                  fanDelta: Math.round(-s.fans * 0.12 - 200), unityDelta: -10, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "記事は黙殺しライブの完成度で証明する",
              hint: "リターン：高評価ならファン大幅増 ／ リスク：噂が独り歩きし団結力が落ちる恐れ",
              resolve: function (s) {
                if (rollSuccess(0.58)) {
                  return {
                    isBad: false, headline: "圧巻のステージで雑音を一蹴",
                    text: "息の合ったパフォーマンスが絶賛され、噂を撥ね返す形でファンを増やした。",
                    fanDelta: Math.round(s.fans * 0.22 + 700), unityDelta: 4, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "沈黙が憶測を呼び支持が鈍化",
                  text: "説明がないまま噂が拡大し、メンバーも周囲の視線に疲弊した。",
                  fanDelta: Math.round(-s.fans * 0.08), unityDelta: -12, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "全員と個別面談し内部のケアを最優先する",
              hint: "リターン：団結力が確実に回復 ／ リスク：対外発信が弱まりファン増は停滞",
              resolve: function (s) {
                return {
                  isBad: false, headline: "揺らいだ関係性を丁寧に修復",
                  text: "外向きの話題作りは控えめになったが、メンバー間の誤解は解消された。",
                  fanDelta: Math.round(s.fans * 0.04), unityDelta: 15, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mkt_tvcm", category: "マーケティング", isAlert: false,
          title: "全国放送CMのタイアップ打診",
          desc: "大手飲料メーカーから" + GROUP_NAME + "へ全国放映CMの起用オファーが届いた。認知度を一気に高める絶好の機会だが、演出の方向性で意見が分かれている。",
          condition: function () { return true; },
          choices: [
            {
              title: "印象に残る攻めた演出で勝負する",
              hint: "リターン：当たればファン激増 ／ リスク：空振りすると伸び悩みと疲労による団結力減",
              resolve: function (s) {
                if (rollSuccess(0.56)) {
                  return {
                    isBad: false, headline: "CMが社会現象級の話題に",
                    text: "印象的なフレーズと演出が広く拡散され、これまで接点のなかった層までファンが急増した。",
                    fanDelta: Math.round(s.fans * 0.44 + 1800), unityDelta: 4, memberNote: "大型案件の成功で自信が芽生えた。"
                  };
                }
                return {
                  isBad: true, headline: "演出の意図が伝わらず不発",
                  text: "奇をてらった構成が裏目に出て話題が広がらず、長期撮影の疲労だけが残った。",
                  fanDelta: Math.round(s.fans * 0.02), unityDelta: -10, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "清潔感重視の王道プランで制作する",
              hint: "リターン：安定した新規ファン獲得 ／ リスク：爆発的な飛躍は起きにくい",
              resolve: function (s) {
                return {
                  isBad: false, headline: "幅広い世代から好印象を獲得",
                  text: "安心して見られる構成が評価され、全国的な認知度とファン数が着実に伸びた。",
                  fanDelta: Math.round(s.fans * 0.22 + 700), unityDelta: 2, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "イメージ保護を優先し辞退・ライブに集中する",
              hint: "リターン：団結力上昇・コア層定着 ／ リスク：新規層の拡大機会を逃す",
              resolve: function (s) {
                return {
                  isBad: false, headline: "ライブの完成度が高まり結束が強化",
                  text: "大規模露出は見送ったが、地道な公演で熱心なファンを着実に増やした。",
                  fanDelta: Math.round(s.fans * 0.11 + 300), unityDelta: 9, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mkt_sns", category: "マーケティング", isAlert: false,
          title: "SNSショート動画の集中展開",
          desc: "新曲リリースに合わせ、SNSでのプロモーション戦略を練る時期だ。若年層への浸透を狙うか、丁寧な発信を続けるか判断が求められる。",
          condition: function () { return true; },
          choices: [
            {
              title: "話題性最優先の過激なバズ企画を投下する",
              hint: "リターン：拡散すればファン急増 ／ リスク：批判を招き団結力とファンが落ち込む恐れ",
              resolve: function (s) {
                if (rollSuccess(0.52)) {
                  return {
                    isBad: false, headline: "動画が数百万回再生を突破",
                    text: "狙い通りにトレンド入りを果たし、新規ファンが短期間で大きく増加した。",
                    fanDelta: Math.round(s.fans * 0.42 + 1500), unityDelta: -2, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "企画が炎上気味に受け止められた",
                  text: "無理な演出がグループのイメージと合わず、既存ファンの離反とメンバーの疲弊を招いた。",
                  fanDelta: Math.round(-s.fans * 0.12 - 200), unityDelta: -12, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "楽曲の魅力を伝える毎日投稿を続ける",
              hint: "リターン：堅実にファン増 ／ リスク：継続負担で団結力がわずかに低下",
              resolve: function (s) {
                return {
                  isBad: false, headline: "地道な発信がじわじわと浸透",
                  text: "派手さはないものの、丁寧な動画制作が新規層の興味を引き、確かな増加につながった。",
                  fanDelta: Math.round(s.fans * 0.19 + 550), unityDelta: -4, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "ファン参加型のダンス企画を展開する",
              hint: "リターン：ファン増と団結力の両立 ／ リスク：伸び幅は中程度",
              resolve: function (s) {
                return {
                  isBad: false, headline: "ファンとの一体感が生まれた",
                  text: "投稿企画が穏やかに盛り上がり、メンバーも楽しみながら活動できた。",
                  fanDelta: Math.round(s.fans * 0.15 + 400), unityDelta: 6, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mkt_tour", category: "マーケティング", isAlert: false,
          title: "全国ツアーの会場規模決定",
          desc: GROUP_NAME + "にとって今年の目玉となるツアー計画が最終段階に入った。背伸びをして大型会場に挑むか、確実な満員を狙うかが分かれ道だ。",
          condition: function () { return true; },
          choices: [
            {
              title: "挑戦的な大型アリーナツアーを敢行する",
              hint: "リターン：成功すればファン大幅増と勢い加速 ／ リスク：空席が目立つと評価と団結力が低下",
              resolve: function (s) {
                if (rollSuccess(0.55)) {
                  return {
                    isBad: false, headline: "圧巻の満員公演で格が一段上がった",
                    text: "大舞台を成功させた実績がメディアでも大きく報じられ、ファン数が飛躍的に伸びた。",
                    fanDelta: Math.round(s.fans * 0.38 + 1500), unityDelta: 10, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "集客に苦戦し空席が目立った",
                  text: "規模が身の丈に合わず、厳しい報道とメンバーの自信喪失につながってしまった。",
                  fanDelta: Math.round(-s.fans * 0.08 - 150), unityDelta: -14, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "確実に満員にできるホール規模で丁寧に回る",
              hint: "リターン：安定したファン増と団結力上昇 ／ リスク：大きな飛躍は起きにくい",
              resolve: function (s) {
                return {
                  isBad: false, headline: "各地で熱気あふれる公演を実現",
                  text: "チケット完売の好循環が生まれ、口コミで堅実にファンが広がった。",
                  fanDelta: Math.round(s.fans * 0.20 + 600), unityDelta: 8, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "オンライン配信中心の全国・海外展開に切り替える",
              hint: "リターン：遠方ファン獲得のチャンス ／ リスク：現場重視のファン離れリスク",
              resolve: function (s) {
                if (rollSuccess(0.65)) {
                  return {
                    isBad: false, headline: "場所を問わず新規ファンを獲得",
                    text: "高品質な映像演出が好評で、地方や海外からの視聴者が新たに定着した。",
                    fanDelta: Math.round(s.fans * 0.24 + 700), unityDelta: 0, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "ライブの熱量が伝わりきらなかった",
                  text: "配信トラブルも重なり、期待したほどの新規獲得には届かなかった。",
                  fanDelta: Math.round(-s.fans * 0.04), unityDelta: -6, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mkt_overseas", category: "マーケティング", isAlert: false,
          title: "海外音楽フェスティバルからの招待",
          desc: "アジア圏の大型フェスから" + GROUP_NAME + "に出演依頼が舞い込んだ。新たな市場を切り開く好機だが、国内活動との両立は容易ではない。",
          condition: function (s) { return s.fans >= 1800 || s.year >= START_YEAR + 2; },
          choices: [
            {
              title: "本格的に現地プロモーションまで踏み込む",
              hint: "リターン：成功すればファン激増 ／ リスク：国内が手薄になり不発時の反動が大きい",
              resolve: function (s) {
                if (rollSuccess(0.54)) {
                  return {
                    isBad: false, headline: "海外公演が大盛況・逆輸入で国内も沸く",
                    text: "現地の熱狂的な映像が国内にも伝わり、国内外から新たなファンが押し寄せた。",
                    fanDelta: Math.round(s.fans * 0.45 + 1800), unityDelta: 6, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "現地浸透に苦戦し国内露出も減少",
                  text: "文化の壁を越えきれず、長期遠征の疲労と国内ファンの寂しさが重なった。",
                  fanDelta: Math.round(-s.fans * 0.08 - 100), unityDelta: -12, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "フェス出演のみに絞り国内活動と両立する",
              hint: "リターン：低リスクで堅実にファン増 ／ リスク：伸び幅は控えめ",
              resolve: function (s) {
                return {
                  isBad: false, headline: "実績作りと国内維持を堅実に両立",
                  text: "海外出演の箔がつき、バランスの良い成長を遂げた。",
                  fanDelta: Math.round(s.fans * 0.18 + 500), unityDelta: 2, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "遠征は見送り国内の大型特番に注力する",
              hint: "リターン：安定した国内支持と団結力維持 ／ リスク：海外開拓の機会を見送る",
              resolve: function (s) {
                return {
                  isBad: false, headline: "国内での地盤がさらに盤石に",
                  text: "移動負担を避けたことで質の高いパフォーマンスを披露し、国内ファンを着実に増やした。",
                  fanDelta: Math.round(s.fans * 0.15 + 450), unityDelta: 6, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mkt_fanclub", category: "マーケティング", isAlert: false,
          title: "ファンコミュニティと会員制度の見直し",
          desc: GROUP_NAME + "のファンクラブ運営方針を刷新する時期が来た。熱心な既存層への還元を厚くするか、無料施策で新規層の入り口を広げるか判断が分かれている。",
          condition: function () { return true; },
          choices: [
            {
              title: "無料コンテンツを大幅開放し新規層を呼び込む",
              hint: "リターン：新規ファン大幅増のチャンス ／ リスク：既存会員の不満による離反リスク",
              resolve: function (s) {
                if (rollSuccess(0.62)) {
                  return {
                    isBad: false, headline: "裾野が大きく広がり新規流入が加速",
                    text: "気軽に触れられる環境が功を奏し、幅広い層から新たなファンを獲得できた。",
                    fanDelta: Math.round(s.fans * 0.30 + 1000), unityDelta: 0, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "既存会員の特別感が薄れ反発を招いた",
                  text: "長く支えてきた層の不満が表面化し、新規の伸びが相殺されてしまった。",
                  fanDelta: Math.round(-s.fans * 0.06), unityDelta: -6, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "会員限定イベントを充実させ熱量を高める",
              hint: "リターン：団結力上昇と確実なファン微増 ／ リスク：爆発的な拡大は起きにくい",
              resolve: function (s) {
                return {
                  isBad: false, headline: "濃い支持基盤が口コミを生んだ",
                  text: "ファンとの距離が縮まり、メンバーのやりがいと安定した人気を両立できた。",
                  fanDelta: Math.round(s.fans * 0.14 + 400), unityDelta: 10, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "異業種企業と組んだ大規模コラボ施策を打つ",
              hint: "リターン：成功すればファン大幅増 ／ リスク：相性が悪いと空振り",
              resolve: function (s) {
                if (rollSuccess(0.58)) {
                  return {
                    isBad: false, headline: "意外性のあるコラボが話題を呼んだ",
                    text: "普段アイドルに触れない層まで注目が集まり、ファン数が大きく跳ね上がった。",
                    fanDelta: Math.round(s.fans * 0.32 + 1100), unityDelta: 2, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "企画が噛み合わず反応が伸び悩み",
                  text: "準備に時間をかけた割に話題が広がらず、成果は限定的だった。",
                  fanDelta: Math.round(s.fans * 0.02), unityDelta: -6, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mkt_variety", category: "マーケティング", isAlert: false,
          title: "深夜の冠バラエティ番組の企画",
          desc: "テレビ局から" + GROUP_NAME + "の冠番組の打診があった。メンバーの素顔を見せる絶好の場だが、企画の方向性によってはイメージを損ねる恐れもある。",
          condition: function () { return true; },
          choices: [
            {
              title: "体を張った企画で強烈な個性を打ち出す",
              hint: "リターン：ウケれば知名度とファン大幅増 ／ リスク：メンバーの負担増で団結力低下",
              resolve: function (s) {
                if (rollSuccess(0.60)) {
                  return {
                    isBad: false, headline: "親しみやすいキャラクターが全国で話題に",
                    text: "名場面がSNSでも広く共有され、アイドルファン以外の視聴者層を取り込んだ。",
                    fanDelta: Math.round(s.fans * 0.32 + 1100), unityDelta: -6, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "企画が空回りし収録現場が疲弊",
                  text: "無理な演出が視聴者に響かず、メンバーの疲労と不満が蓄積してしまった。",
                  fanDelta: Math.round(-s.fans * 0.05), unityDelta: -12, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "トークと音楽企画中心の落ち着いた構成にする",
              hint: "リターン：団結力上昇と堅実なファン増 ／ リスク：急激なブレイクは起きにくい",
              resolve: function (s) {
                return {
                  isBad: false, headline: "掛け合いの良さが好感を集めた",
                  text: "等身大の魅力が伝わり、メンバー自身も収録を楽しみながら支持を広げた。",
                  fanDelta: Math.round(s.fans * 0.16 + 480), unityDelta: 8, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "放送を見送り配信オリジナルの音楽番組を作る",
              hint: "リターン：音楽ファン層を獲得 ／ リスク：一般層への広がりは限定的",
              resolve: function (s) {
                return {
                  isBad: false, headline: "質の高い音楽配信でコア評価が上昇",
                  text: "派手な露出はないものの、歌唱力と表現力が評価され着実にファンを増やした。",
                  fanDelta: Math.round(s.fans * 0.13 + 360), unityDelta: 5, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mkt_drama", category: "マーケティング", isAlert: false, spotlight: "single",
          title: "話題作ドラマの主題歌と出演オファー",
          desc: function (s) {
            const target = s.eventSubject ? s.eventSubject.name : "人気メンバー";
            return "プライム帯の連続ドラマから主題歌の依頼と同時に、" + target + "への主要キャスト抜擢の打診が届いた。露出増の好機だが格差への懸念もある。";
          },
          condition: function (s) { return s.members.length >= 2; },
          choices: [
            {
              title: "主題歌と単独出演の両方を引き受ける",
              hint: "リターン：ヒットすればファン激増 ／ リスク：個人仕事への偏りで団結力が低下",
              resolve: function (s) {
                const target = s.eventSubject ? s.eventSubject.name : "起用メンバー";
                if (rollSuccess(0.62)) {
                  return {
                    isBad: false, headline: "ドラマが大ヒットし主題歌もチャート上位に",
                    text: target + "の好演が大きな話題となり、グループ全体の知名度が一気に跳ね上がった。",
                    fanDelta: Math.round(s.fans * 0.40 + 1600), unityDelta: -10,
                    memberNote: "個人露出の偏りによりグループ内の均衡がやや揺らいだ。"
                  };
                }
                return {
                  isBad: true, headline: "作品が伸び悩み撮影負担だけが残った",
                  text: "視聴率が振るわず、多忙によるすれ違いでグループ内の距離が広がってしまった。",
                  fanDelta: Math.round(s.fans * 0.03), unityDelta: -14, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "主題歌のみ受け、全員でプロモーションに立つ",
              hint: "リターン：団結力を保ちつつ安定したファン増 ／ リスク：最大の話題性は譲る形になる",
              resolve: function (s) {
                return {
                  isBad: false, headline: "主題歌が幅広い層に親しまれた",
                  text: "全員で音楽番組に出演したことで結束を保ちながら新規ファンを獲得できた。",
                  fanDelta: Math.round(s.fans * 0.22 + 700), unityDelta: 6, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "メンバー全員のゲスト出演を条件に交渉する",
              hint: "リターン：通れば団結力・ファンともに好結果 ／ リスク：条件が合わず破談の可能性",
              resolve: function (s) {
                if (rollSuccess(0.54)) {
                  return {
                    isBad: false, headline: "全員出演の特別回が大きな反響を呼んだ",
                    text: "交渉が実を結び、グループ全員の魅力を視聴者に届ける絶好の機会となった。",
                    fanDelta: Math.round(s.fans * 0.30 + 1000), unityDelta: 10, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "条件面で折り合わず企画が白紙に",
                  text: "惜しくも起用は見送りとなり、今年の大型タイアップの機会を逃した。",
                  fanDelta: 0, unityDelta: 2, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mkt_photobook", category: "マーケティング", isAlert: false,
          title: "グループ写真集と記念グッズの展開",
          desc: "出版社から" + GROUP_NAME + "の豪華写真集と全国展示イベントの企画が持ち込まれた。販売戦略と制作規模を決める必要がある。",
          condition: function () { return true; },
          choices: [
            {
              title: "海外ロケを敢行した大規模プロモーションを打つ",
              hint: "リターン：成功すればファン大幅増と結束強化 ／ リスク：話題不発時は反動あり",
              resolve: function (s) {
                if (rollSuccess(0.60)) {
                  return {
                    isBad: false, headline: "写真集が重版を重ねる大ヒットに",
                    text: "洗練されたビジュアルが女性誌やSNSでも取り上げられ、新しい支持層が広がった。",
                    fanDelta: Math.round(s.fans * 0.28 + 950), unityDelta: 8,
                    memberNote: "海外ロケを通じてメンバー間の親睦も深まった。"
                  };
                }
                return {
                  isBad: true, headline: "販売が伸び悩み話題も限定的",
                  text: "予算をかけた割に新規層への広がりが弱く、厳しい結果に終わった。",
                  fanDelta: Math.round(s.fans * 0.03), unityDelta: -4, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "複数バージョン特典で既存ファンの購入を促す",
              hint: "リターン：短期的な話題作り ／ リスク：商法への反発でファン離れや団結力減の恐れ",
              resolve: function (s) {
                if (rollSuccess(0.50)) {
                  return {
                    isBad: false, headline: "ランキング1位獲得がニュースに",
                    text: "週間トップの実績がメディアで報じられ、結果的に新規ファンの流入につながった。",
                    fanDelta: Math.round(s.fans * 0.22 + 750), unityDelta: -6, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "過度な特典商法に批判が集まった",
                  text: "ファンの負担を強いる姿勢が反感を買い、メンバーも複雑な思いを抱えた。",
                  fanDelta: Math.round(-s.fans * 0.10 - 150), unityDelta: -10, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "展示会とトークイベント中心の丁寧な企画にする",
              hint: "リターン：団結力上昇と堅実なファン増 ／ リスク：売上規模は控えめ",
              resolve: function (s) {
                return {
                  isBad: false, headline: "温かな交流イベントが好評を博した",
                  text: "作品へのこだわりが丁寧に伝わり、長く応援してくれるファンが着実に増えた。",
                  fanDelta: Math.round(s.fans * 0.14 + 420), unityDelta: 9, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mgmt_conflict", category: "グループ運営", isAlert: false,
          title: "メンバー間で音楽性の方向性が対立",
          desc: "王道アイドル路線を続けたい派と、アーティスト色を強めたい派で意見が割れている。放置すれば内部崩壊を招きかねない。",
          condition: function () { return true; },
          choices: [
            {
              title: "仕事を抑えて全員参加の合宿対話を行う",
              hint: "リターン：団結力が大きく回復 ／ リスク：露出が減りファン数は伸び悩む",
              resolve: function (s) {
                return {
                  isBad: false, headline: "本音の対話で再び一枚岩に",
                  text: "プロモーション機会は減ったものの、互いの理想を共有できたことで団結力が大きく高まった。",
                  fanDelta: Math.round(s.fans * 0.03), unityDelta: 18, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "運営主導で売れ筋の路線に強制統一する",
              hint: "リターン：制作が加速しファン増 ／ リスク：不満が蓄積し団結力が大きく低下",
              resolve: function (s) {
                return {
                  isBad: false, headline: "迷いのない施策で数字は伸びた",
                  text: "市場ニーズに沿った展開が当たりファンは増えたが、現場には強い不満が残った。",
                  fanDelta: Math.round(s.fans * 0.24 + 650), unityDelta: -16, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "派生ユニットを立ち上げ双方の個性を活かす",
              hint: "リターン：多様な層を獲得・団結力維持 ／ リスク：分散による不発リスクあり",
              resolve: function (s) {
                if (rollSuccess(0.64)) {
                  return {
                    isBad: false, headline: "二面性がグループの強みに変わった",
                    text: "それぞれの志向を活かした企画が好評を博し、新しいファン層と納得感の両方を得た。",
                    fanDelta: Math.round(s.fans * 0.26 + 800), unityDelta: 8, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "方向性が散漫になり支持が分散",
                  text: "グループとしての軸が見えにくくなり、期待したほどの広がりは生まれなかった。",
                  fanDelta: Math.round(-s.fans * 0.06), unityDelta: -6, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mgmt_fatigue", category: "グループ運営", isAlert: false,
          title: "過密スケジュールによる疲労の蓄積",
          desc: "メディア出演と公演が続き、メンバーの表情に疲れが見え始めている。今ここで休むか、勢いを止めずに走り切るかが問われる。",
          condition: function () { return true; },
          choices: [
            {
              title: "1か月の完全休養を設け心身を整える",
              hint: "リターン：団結力が大幅回復 ／ リスク：露出減でファン数が一時停滞",
              resolve: function (s) {
                return {
                  isBad: false, headline: "十分な休養で活気を取り戻した",
                  text: "活動休止期間の影響でファン数は横ばいとなったが、メンバーの笑顔と団結力は見違えるほど回復した。",
                  fanDelta: 0, unityDelta: 20, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "案件を厳選し負担を減らしながら継続する",
              hint: "リターン：団結力とファンをバランスよく維持 ／ リスク：大きな伸びは期待しにくい",
              resolve: function (s) {
                return {
                  isBad: false, headline: "無理のないペースで着実に前進",
                  text: "質の高い仕事に絞ったことで疲労を和らげつつ、ファン数も緩やかに伸ばした。",
                  fanDelta: Math.round(s.fans * 0.12 + 300), unityDelta: 8, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "今が勝負所と見てさらなる攻勢をかける",
              hint: "リターン：勢いに乗ればファン大幅増 ／ リスク：燃え尽きによる団結力の急落",
              resolve: function (s) {
                if (rollSuccess(0.58)) {
                  return {
                    isBad: false, headline: "怒涛の露出で一気にブレイク",
                    text: "連日の出演が実を結びファンは大きく増えたが、メンバーの消耗は深刻な水準に達した。",
                    fanDelta: Math.round(s.fans * 0.34 + 1200), unityDelta: -18, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "体調不良が相次ぎ公演に支障",
                  text: "無理がたたってパフォーマンスが落ち込み、ファンとメンバー双方の信頼を損ねた。",
                  fanDelta: Math.round(-s.fans * 0.10 - 200), unityDelta: -22, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mgmt_rebrand", category: "グループ運営", isAlert: false,
          title: "楽曲コンセプトの刷新提案",
          desc: "プロデューサー陣から、" + GROUP_NAME + "のイメージを一新する大胆な路線変更案が提示された。マンネリ打破の好機だが既存ファンの反応は読めない。",
          condition: function () { return true; },
          choices: [
            {
              title: "洗練された大人路線へ大きく舵を切る",
              hint: "リターン：新層開拓でファン大幅増 ／ リスク：既存ファン離れのリスクあり",
              resolve: function (s) {
                if (rollSuccess(0.58)) {
                  return {
                    isBad: false, headline: "新路線が音楽ファン層に高く評価",
                    text: "表現の幅が広がったことで新規支持が大きく伸び、グループに新たな魅力が加わった。",
                    fanDelta: Math.round(s.fans * 0.34 + 1200), unityDelta: 4, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "急な変化に既存ファンが戸惑った",
                  text: "従来の良さを求める声が多く、新層への浸透も中途半端に終わった。",
                  fanDelta: Math.round(-s.fans * 0.12 - 200), unityDelta: -8, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "メンバー主導のセルフプロデュース楽曲に挑む",
              hint: "リターン：成功すれば団結力・ファンともに大幅増 ／ リスク：完成度不足の不発リスク",
              resolve: function (s) {
                if (rollSuccess(0.60)) {
                  return {
                    isBad: false, headline: "等身大の楽曲が深い共感を呼んだ",
                    text: "メンバー自身が言葉と表現を紡いだ作品が話題となり、結束と支持の両方が大きく伸びた。",
                    fanDelta: Math.round(s.fans * 0.28 + 900), unityDelta: 14, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "制作の重圧で仕上がりが伸び悩み",
                  text: "意欲的な試みだったが期待値に届かず、制作時の意見衝突も尾を引いた。",
                  fanDelta: Math.round(-s.fans * 0.04), unityDelta: -8, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "従来の王道スタイルをさらに磨き上げる",
              hint: "リターン：堅実な支持と団結力維持 ／ リスク：新鮮味に欠け伸び幅は控えめ",
              resolve: function (s) {
                return {
                  isBad: false, headline: "ブレない魅力が安心感を与えた",
                  text: "大きな波乱なく期待に応え続け、着実にファン層を広げた。",
                  fanDelta: Math.round(s.fans * 0.14 + 400), unityDelta: 5, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mgmt_center", category: "グループ運営", isAlert: false, spotlight: "youngest",
          title: "次期シングルのセンター体制決定",
          desc: "勝負曲となる新シングルのフォーメーションを決める時期だ。若手を大抜擢して新風を吹かせるか、全員が納得する体制を取るかが焦点となる。",
          condition: function (s) { return s.members.length >= 3; },
          choices: [
            {
              title: "最年少メンバーを思い切って新センターに抜擢する",
              hint: "リターン：話題性でファン大幅増のチャンス ／ リスク：先輩の反発や重圧による失敗リスク",
              resolve: function (s) {
                const youngest = getYoungestMember(s.members);
                if (rollSuccess(0.58)) {
                  if (youngest) youngest.role = "センター";
                  return {
                    isBad: false, headline: "フレッシュな新センターが鮮烈な輝きを放つ",
                    text: (youngest ? youngest.name : "若手") + "の抜擢が話題を呼び、新時代の到来を印象づけた。",
                    fanDelta: Math.round(s.fans * 0.34 + 1200), unityDelta: -6,
                    memberNote: youngest ? youngest.name + "が新センターに就任。" : "体制を刷新。"
                  };
                }
                return {
                  isBad: true, headline: "重圧と周囲の戸惑いが表に出てしまった",
                  text: "期待に応えきれず、抜擢人事を巡るぎこちなさがグループ内に残った。",
                  fanDelta: Math.round(-s.fans * 0.06), unityDelta: -14, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "曲ごとにセンターを入れ替えるWセンター制を採る",
              hint: "リターン：団結力上昇と安定した支持 ／ リスク：象徴性が薄れ伸び幅は中程度",
              resolve: function (s) {
                return {
                  isBad: false, headline: "全員が主役になれる体制で士気が高まった",
                  text: "多様な魅力を打ち出せたことで、メンバーの納得感と堅実な成長を両立した。",
                  fanDelta: Math.round(s.fans * 0.16 + 480), unityDelta: 10, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "ファン投票イベントでセンターを決定する",
              hint: "リターン：大きな話題と新規流入 ／ リスク：順位格差で団結力が大きく下がる",
              resolve: function (s) {
                return {
                  isBad: false, headline: "投票企画が盛り上がり注目度が急上昇",
                  text: "世間の話題をさらってファン数は伸びたが、順位を巡る緊張感で団結力は低下した。",
                  fanDelta: Math.round(s.fans * 0.28 + 900), unityDelta: -14, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "mgmt_documentary", category: "グループ運営", isAlert: false,
          title: "長期密着ドキュメンタリー映画の打診",
          desc: "気鋭の映画監督から" + GROUP_NAME + "の舞台裏を1年間追うドキュメンタリー映画の制作提案が届いた。深い共感を呼ぶ反面、本音や葛藤も映し出される。",
          condition: function (s) { return s.year >= START_YEAR + 1; },
          choices: [
            {
              title: "葛藤や涙も含めてありのままを撮影させる",
              hint: "リターン：名作となればファン・団結力ともに大幅増 ／ リスク：内部の不満が露呈する恐れ",
              resolve: function (s) {
                if (rollSuccess(0.62)) {
                  return {
                    isBad: false, headline: "真摯な歩みが映画ファンにも深く響いた",
                    text: "飾らない努力の記録が口コミで広がり、熱心な新規ファンと強い結束をもたらした。",
                    fanDelta: Math.round(s.fans * 0.30 + 1000), unityDelta: 12, memberNote: "メンバー構成に変更なし。"
                  };
                }
                return {
                  isBad: true, headline: "すれ違いの場面ばかりが切り取られた",
                  text: "緊張したやり取りが誤解を招き、公開後にメンバー間の関係修復が必要となった。",
                  fanDelta: Math.round(-s.fans * 0.08), unityDelta: -12, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "ライブ制作と成長に焦点を絞った構成で受ける",
              hint: "リターン：安全に好印象と団結力を得る ／ リスク：爆発的な話題は起きにくい",
              resolve: function (s) {
                return {
                  isBad: false, headline: "誠実な記録映像が好意的に迎えられた",
                  text: "プロ意識の高さが伝わり、既存ファンの満足度向上と着実な新規獲得につながった。",
                  fanDelta: Math.round(s.fans * 0.16 + 450), unityDelta: 7, memberNote: "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "カメラの密着による負担を避けて辞退する",
              hint: "リターン：メンバーの心理的負担を守り団結力微増 ／ リスク：露出機会を逃す",
              resolve: function (s) {
                return {
                  isBad: false, headline: "落ち着いた環境で通常活動に専念",
                  text: "大きな跳躍はなかったが、余計なストレスを避けて安定した1年を過ごした。",
                  fanDelta: Math.round(s.fans * 0.08 + 200), unityDelta: 6, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        },
        {
          id: "generation_shift", category: "世代交代・進路", isAlert: false, spotlight: "oldest",
          title: "世代交代と卒業公演の検討",
          desc: function (s) {
            const oldest = getOldestMember(s.members);
            return (oldest ? oldest.name + "（" + oldest.age + "歳）をはじめ、" : "") + GROUP_NAME + "の年齢構成が上がってきた。卒業公演で新陳代謝を図るか、現メンバーの円熟味を貫くかが分かれ道となる。";
          },
          condition: function (s) { return getMaxAge(s.members) >= 23 && s.members.length >= 2; },
          choices: [
            {
              title: "最年長メンバーの卒業公演を開き、若手1名を補充する",
              hint: "リターン：若返りと話題性でファン増 ／ リスク：体制変化で団結力が一時低下",
              resolve: function (s) {
                const grad = graduateOldest();
                const added = addQuickYoungMembers(1);
                const gradText = grad ? grad.name + "（" + grad.age + "歳）が卒業。" : "";
                const addText = added.length ? "新加入：" + formatMemberListBrief(added) + "。" : "";
                if (rollSuccess(0.68)) {
                  return {
                    isBad: false, headline: "感動の卒業公演と新時代の幕開け",
                    text: "温かな送り出しと新戦力の合流が好意的に受け止められ、グループの未来が開けた。",
                    fanDelta: Math.round(s.fans * 0.22 + 750), unityDelta: -5,
                    memberNote: gradText + (addText ? " " + addText : "")
                  };
                }
                return {
                  isBad: true, headline: "卒業ロスが大きく一時的に足踏み",
                  text: "若返り自体は進んだものの、中心的存在の卒業を惜しむ声が多く、体制が落ち着くまで時間を要した。",
                  fanDelta: Math.round(-s.fans * 0.08), unityDelta: -10,
                  memberNote: gradText + (addText ? " " + addText : "")
                };
              }
            },
            {
              title: "最年長メンバーの卒業のみ行いスリム化する",
              hint: "リターン：団結力を保ちつつ確実に若返る ／ リスク：ファン増加は控えめ",
              resolve: function (s) {
                const grad = graduateOldest();
                return {
                  isBad: false, headline: "引き締まった体制で再出発",
                  text: "これまでの功績を称える卒業公演が成功し、残ったメンバーの結束も保たれた。",
                  fanDelta: Math.round(s.fans * 0.10 + 300), unityDelta: 4,
                  memberNote: grad ? grad.name + "（" + grad.age + "歳）が円満卒業。" : "メンバー構成に変更なし。"
                };
              }
            },
            {
              title: "成熟した現体制の魅力を前面に出し卒業を見送る",
              hint: "リターン：団結力が大きく上昇 ／ リスク：平均年齢上昇でファンの伸びが鈍化",
              resolve: function (s) {
                return {
                  isBad: false, headline: "円熟のパフォーマンスで結束が深まる",
                  text: "長年培った呼吸の良さが評価されたが、平均年齢の上昇による課題は残された。",
                  fanDelta: Math.round(s.fans * 0.10 + 300), unityDelta: 12, memberNote: "メンバー構成に変更なし。"
                };
              }
            }
          ]
        }
      ];

      function initState() {
        const initialMembers = INITIAL_ROSTER.map(function (m) {
          const hiddenProfile = rollHiddenGrowthProfile();
          return {
            name: m.name, age: m.age, joinedYear: m.joinedYear, gen: m.gen,
            role: m.role, ability: m.ability,
            growthPace: hiddenProfile.growthPace, declinePace: hiddenProfile.declinePace,
            awakened: false, portraitBase: m.portraitBase || null, visual: Object.assign({}, m.visual)
          };
        });
        sortMembers(initialMembers);
        pendingGraduateMember = null;
        latestResultDataUrl = "";
        state = {
          phase: "event", year: START_YEAR, fans: INITIAL_FANS, peakFans: INITIAL_FANS,
          unity: INITIAL_UNITY, members: initialMembers, former: [],
          usedNames: initialMembers.map(function (m) { return m.name; }),
          nextGen: 1, slumpYears: 0, recentEventIds: [], currentEvent: null,
          eventSubject: null, eventSubject2: null, eventGroupTargets: [],
          scoutCandidates: [], scoutSelectedIds: [], pendingEnd: null, history: []
        };
      }

      function getScoutWeightByAvgAge(avgAge) {
        if (avgAge >= 25.0) return 5.5;
        if (avgAge >= 23.5) return 3.8;
        if (avgAge >= 22.0) return 2.4;
        if (avgAge >= 20.8) return 1.6;
        return 1.0;
      }
      function getScandalWeightByUnity(unity) {
        if (unity >= 75) return 0.35;
        if (unity >= 55) return 1.1;
        if (unity >= 38) return 2.5;
        if (unity >= 22) return 4.2;
        return 6.5;
      }
      function getTroubleWeightByUnity(unity) {
        if (unity >= 75) return 0.45;
        if (unity >= 55) return 1.1;
        if (unity >= 38) return 2.2;
        return 3.6;
      }
      function pickWeightedItem(items) {
        const total = items.reduce(function (acc, item) { return acc + item.weight; }, 0);
        let r = Math.random() * total;
        for (let i = 0; i < items.length; i++) {
          r -= items[i].weight;
          if (r <= 0) return items[i].ev;
        }
        return items[items.length - 1].ev;
      }

      function assignEventSubjects(selected) {
        const pair = pickTwoDistinctMembers();
        state.eventSubject = pair[0];
        state.eventSubject2 = pair[1];
        if (selected.isMultiLeave && state.members.length >= 3) {
          const leaveCount = state.members.length >= 6 && Math.random() < 0.45 ? 3 : 2;
          state.eventGroupTargets = getOldestMembers(state.members, leaveCount);
        } else {
          state.eventGroupTargets = [];
        }
      }

      function pickNextEvent() {
        const avgAge = getAverageAge(state.members);
        const maxAge = getMaxAge(state.members);

        if (avgAge > 25.0 && state.members.length >= 1) {
          const chance = clamp(0.18 + (avgAge - 25.0) * 0.16, 0.18, 0.72);
          if (Math.random() < chance) {
            state.currentEvent = ALL_MARRIAGE_EVENT;
            assignEventSubjects(ALL_MARRIAGE_EVENT);
            state.scoutCandidates = [];
            state.scoutSelectedIds = [];
            return;
          }
        }

        const eligible = EVENTS.filter(function (ev) {
          return (!ev.condition || ev.condition(state)) && state.recentEventIds.indexOf(ev.id) === -1;
        });
        const pool = eligible.length ? eligible : EVENTS.filter(function (ev) { return !ev.condition || ev.condition(state); });

        const scoutWeight = getScoutWeightByAvgAge(avgAge);
        const scandalWeight = getScandalWeightByUnity(state.unity);
        const troubleWeight = getTroubleWeightByUnity(state.unity);

        const weightedItems = pool.map(function (ev) {
          let w = 1.0;
          if (ev.isScout) w = scoutWeight;
          else if (ev.isScandal) w = scandalWeight;
          else if (ev.isTrouble) w = troubleWeight;
          else if (ev.isMultiLeave) w = avgAge >= 23.0 ? 2.4 : 1.1;
          else if (ev.id === "generation_shift" && (maxAge >= 24 || state.members.length >= MAX_MEMBERS)) {
            w = state.members.length >= MAX_MEMBERS ? 3.2 : 1.8;
          }
          return { ev: ev, weight: w };
        });

        const selected = pickWeightedItem(weightedItems);
        state.recentEventIds.push(selected.id);
        if (state.recentEventIds.length > 5) state.recentEventIds.shift();

        state.currentEvent = selected;
        assignEventSubjects(selected);
        if (selected.isScout) {
          state.scoutCandidates = generateScoutCandidates(selected.scoutConfig);
          state.scoutSelectedIds = [];
        } else {
          state.scoutCandidates = [];
          state.scoutSelectedIds = [];
        }
      }

      function updateStatusUI() {
        const tenure = state.year - START_YEAR + 1;
        const avgAge = getAverageAge(state.members);
        const avgAbility = getAverageAbility(state.members);
        const ageMult = getAgeGrowthMultiplier(avgAge);
        const abilityMult = getAbilityGrowthMultiplier(avgAbility);
        const totalGrowthPct = Math.round(ageMult * abilityMult * 100);
        const riskInfo = getScandalRiskLabel(state.unity);

        el.statYear.textContent = state.year + "年";
        el.statTenure.textContent = "活動" + tenure + "年目";
        el.statFans.textContent = formatNumber(state.fans) + "人";
        el.statSlump.textContent = "連続不振 " + state.slumpYears + " / " + MAX_SLUMP_YEARS + "年（年+5%未満）";
        el.statSlump.classList.toggle("is-warn", state.slumpYears >= 2);
        el.statUnity.textContent = state.unity + "%";
        el.statUnity.classList.toggle("is-warn", state.unity <= 35);
        el.unityBar.style.width = state.unity + "%";
        el.unityBar.classList.toggle("is-low", state.unity <= 35);
        el.statRisk.textContent = riskInfo.text;
        el.statRisk.classList.toggle("is-warn", riskInfo.warn);
        el.statMembers.textContent = state.members.length + "名 / 上限" + MAX_MEMBERS;
        if (state.members.length) {
          el.statAge.textContent = "平均 " + avgAge.toFixed(1) + "歳 ／ 能力 " + Math.round(avgAbility);
          el.statAbilityMeta.textContent = "総合伸び率 " + totalGrowthPct + "%（能力 " + Math.round(abilityMult * 100) + "%）";
        } else {
          el.statAge.textContent = "在籍メンバーなし";
          el.statAbilityMeta.textContent = "";
        }
        el.statAge.classList.toggle("is-warn", avgAge > 25.0);
        el.statAbilityMeta.classList.toggle("is-warn", totalGrowthPct <= 75);
      }

      function renderEventSpotlight(ev) {
        let targets = [];
        if (ev.spotlight === "single" && state.eventSubject) targets = [state.eventSubject];
        else if (ev.spotlight === "pair") {
          if (state.eventSubject) targets.push(state.eventSubject);
          if (state.eventSubject2) targets.push(state.eventSubject2);
        } else if (ev.spotlight === "group" && state.eventGroupTargets.length) targets = state.eventGroupTargets.slice();
        else if (ev.spotlight === "oldest") {
          const oldest = getOldestMember(state.members);
          if (oldest) targets = [oldest];
        } else if (ev.spotlight === "youngest") {
          const youngest = getYoungestMember(state.members);
          if (youngest) targets = [youngest];
        } else if (ev.spotlight === "oldYoung") {
          const oldM = getOldestMember(state.members);
          const youngM = getYoungestMember(state.members);
          if (oldM) targets.push(oldM);
          if (youngM && youngM !== oldM) targets.push(youngM);
        }

        el.eventSpotlight.innerHTML = "";
        if (!targets.length) {
          el.eventSpotlight.classList.add("hidden");
          return;
        }
        targets.forEach(function (m) {
          const chip = document.createElement("div");
          chip.className = "spotlight-chip";
          const av = document.createElement("div");
          av.className = "avatar-box avatar-sm";
          renderMemberAvatar(av, m);
          const meta = document.createElement("div");
          meta.className = "spotlight-meta";
          const nm = document.createElement("span");
          nm.className = "spotlight-name";
          nm.textContent = m.name + "（" + m.age + "歳）";
          const sb = document.createElement("span");
          sb.className = "spotlight-sub";
          sb.textContent = m.role + " ／ 能力 " + m.ability;
          meta.appendChild(nm);
          meta.appendChild(sb);
          chip.appendChild(av);
          chip.appendChild(meta);
          el.eventSpotlight.appendChild(chip);
        });
        el.eventSpotlight.classList.remove("hidden");
      }

      function renderRosterModal() {
        const avgAge = getAverageAge(state.members);
        const avgAbility = getAverageAbility(state.members);
        const totalPct = Math.round(getAgeGrowthMultiplier(avgAge) * getAbilityGrowthMultiplier(avgAbility) * 100);

        el.rosterSummary.textContent = state.members.length
          ? "在籍 " + state.members.length + "名（平均 " + avgAge.toFixed(1) + "歳・平均能力 " + Math.round(avgAbility) + "・伸び率 " + totalPct + "%）"
          : "在籍 0名";

        const canOfficeGraduate = state.phase === "event" && state.members.length >= 2;
        el.rosterNote.textContent = state.phase === "event"
          ? "事務所の意向でメンバーを卒業させることができます（残り1名の場合は不可）。実行すると団結力が -" + OFFICE_GRAD_UNITY_PENALTY + "% 低下します。"
          : "事務所意向での卒業操作は、各年の判断前（イベント画面）でのみ実行できます。";

        if (pendingGraduateMember && state.members.indexOf(pendingGraduateMember) !== -1 && canOfficeGraduate) {
          el.gradConfirmText.textContent =
            pendingGraduateMember.name + "（" + pendingGraduateMember.age + "歳）を事務所の意向で卒業させますか？ 団結力が -" +
            OFFICE_GRAD_UNITY_PENALTY + "% 低下します（現在 " + state.unity + "% → " +
            Math.max(0, state.unity - OFFICE_GRAD_UNITY_PENALTY) + "%）。";
          el.gradConfirmBox.classList.remove("hidden");
        } else {
          pendingGraduateMember = null;
          el.gradConfirmBox.classList.add("hidden");
        }

        el.activeRosterList.innerHTML = "";
        if (state.members.length === 0) {
          const empty = document.createElement("p");
          empty.className = "roster-note";
          empty.textContent = "現在、在籍メンバーはいません。";
          el.activeRosterList.appendChild(empty);
        } else {
          state.members.forEach(function (m) {
            const row = document.createElement("div");
            row.className = "roster-card";
            const left = document.createElement("div");
            left.className = "roster-left";
            const av = document.createElement("div");
            av.className = "avatar-box avatar-md";
            renderMemberAvatar(av, m);
            const info = document.createElement("div");
            info.className = "roster-info";

            const nameLine = document.createElement("div");
            nameLine.className = "roster-name-line";
            nameLine.textContent = m.name + "（" + m.age + "歳）";

            const subLine = document.createElement("div");
            subLine.className = "roster-sub-line";
            subLine.textContent = m.gen + "期（" + m.joinedYear + "年加入） ／ 担当：" + m.role;

            const abRow = document.createElement("div");
            abRow.className = "ability-row";
            const abText = document.createElement("span");
            abText.className = "ability-text";
            abText.textContent = "能力 " + m.ability;
            const barTrack = document.createElement("div");
            barTrack.className = "ability-bar-track";
            const barFill = document.createElement("div");
            barFill.className = "ability-bar-fill" + (m.ability >= 75 ? " is-high" : "");
            barFill.style.width = clamp(m.ability, 0, 100) + "%";
            barTrack.appendChild(barFill);
            abRow.appendChild(abText);
            abRow.appendChild(barTrack);

            info.appendChild(nameLine);
            info.appendChild(subLine);
            info.appendChild(abRow);
            left.appendChild(av);
            left.appendChild(info);
            row.appendChild(left);

            if (state.phase === "event") {
              const gradBtn = document.createElement("button");
              gradBtn.type = "button";
              gradBtn.className = "btn-danger-outline";
              gradBtn.textContent = "卒業させる";
              gradBtn.disabled = !canOfficeGraduate;
              gradBtn.addEventListener("click", function () {
                if (isLocked || !canOfficeGraduate) return;
                SoundEngine.playSe("click");
                pendingGraduateMember = m;
                renderRosterModal();
              });
              row.appendChild(gradBtn);
            }
            el.activeRosterList.appendChild(row);
          });
        }

        el.formerRosterBody.innerHTML = "";
        if (state.former.length > 0) {
          el.formerSection.classList.remove("hidden");
          state.former.forEach(function (f) {
            const tr = document.createElement("tr");
            const tdName = document.createElement("td");
            tdName.textContent = f.name + "（" + f.gen + "期）";
            const tdAge = document.createElement("td");
            tdAge.className = "num";
            tdAge.textContent = f.age + "歳 / 能力" + (f.ability || "-");
            const tdPeriod = document.createElement("td");
            tdPeriod.className = "num";
            tdPeriod.textContent = f.joinedYear + "-" + f.leftYear + "年";
            const tdReason = document.createElement("td");
            const pill = document.createElement("span");
            pill.className = "status-pill" + (f.isAlert ? " is-alert" : "");
            pill.textContent = f.reason;
            tdReason.appendChild(pill);
            tr.appendChild(tdName);
            tr.appendChild(tdAge);
            tr.appendChild(tdPeriod);
            tr.appendChild(tdReason);
            el.formerRosterBody.appendChild(tr);
          });
        } else {
          el.formerSection.classList.add("hidden");
        }
      }

      function executeOfficeGraduation() {
        if (isLocked || !pendingGraduateMember || state.phase !== "event" || state.members.length < 2) return;
        isLocked = true;
        SoundEngine.playSe("graduate");

        const target = pendingGraduateMember;
        pendingGraduateMember = null;
        const removed = removeMember(target, "事務所方針卒業", true);

        if (removed) {
          state.unity = clamp(state.unity - OFFICE_GRAD_UNITY_PENALTY, 0, 100);
          state.history.push(
            state.year + "年｜事務所意向により" + removed.name + "（" + removed.age + "歳）が卒業（団結力 -" + OFFICE_GRAD_UNITY_PENALTY + "%）"
          );
          if (state.unity <= 0) {
            state.pendingEnd = {
              title: "団結力の崩壊により解散",
              reason: "事務所意向での卒業発表を機にメンバー間の信頼が限界を迎え、" + GROUP_NAME + "の継続が不可能となった。"
            };
            el.rosterModal.classList.add("is-hidden");
            renderEndScreen();
            window.setTimeout(function () { isLocked = false; }, 180);
            return;
          }
          if (state.currentEvent) {
            if (state.currentEvent.isScout) {
              renderScoutUI();
            } else {
              const needsReassign =
                state.eventSubject === removed || state.eventSubject2 === removed ||
                (state.eventGroupTargets && state.eventGroupTargets.indexOf(removed) !== -1);
              if (needsReassign) {
                if (state.currentEvent.condition && !state.currentEvent.condition(state)) pickNextEvent();
                else assignEventSubjects(state.currentEvent);
              }
              renderEvent();
            }
          }
        }
        updateStatusUI();
        renderRosterModal();
        window.setTimeout(function () { isLocked = false; }, 180);
      }

      function estimateScoutUnity(selectedCandidates, config) {
        if (!selectedCandidates.length) return 8;
        let total = config.unityOffset || 0;
        selectedCandidates.forEach(function (c) { total += c.archetype.unityDelta; });
        if (selectedCandidates.length >= 2) {
          total -= (selectedCandidates.length - 1) * (config.crowdPenaltyPerExtra || 3);
        }
        return total;
      }

      function renderScoutUI() {
        const ev = state.currentEvent;
        const slotsLeft = Math.max(0, MAX_MEMBERS - state.members.length);
        const maxSelectable = Math.min(slotsLeft, state.scoutCandidates.length);
        const selectedCount = state.scoutSelectedIds.length;

        el.scoutContainer.innerHTML = "";
        const guide = document.createElement("div");
        guide.className = "scout-guide";
        guide.textContent =
          "合格させる候補者をタップして選んでください（0名〜最大" + maxSelectable +
          "名まで）。人数が多いほど話題性と若返り効果が高まりますが、団結力への負担も増します。";
        el.scoutContainer.appendChild(guide);

        const listEl = document.createElement("div");
        listEl.className = "candidate-list";

        state.scoutCandidates.forEach(function (cand) {
          const isSelected = state.scoutSelectedIds.indexOf(cand.id) !== -1;
          const isFull = !isSelected && selectedCount >= maxSelectable;

          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "candidate-btn" + (isSelected ? " is-selected" : "");
          btn.disabled = isFull;
          btn.setAttribute("aria-pressed", isSelected ? "true" : "false");

          const av = document.createElement("div");
          av.className = "avatar-box avatar-md";
          renderMemberAvatar(av, cand);

          const body = document.createElement("div");
          body.className = "candidate-body";
          const top = document.createElement("div");
          top.className = "candidate-top";
          const left = document.createElement("div");
          const nameSpan = document.createElement("span");
          nameSpan.className = "candidate-name";
          nameSpan.textContent = cand.name + "（" + cand.age + "歳）";
          const metaSpan = document.createElement("span");
          metaSpan.className = "candidate-meta";
          metaSpan.textContent = " ／ " + cand.role + "・" + cand.archetype.label;
          left.appendChild(nameSpan);
          left.appendChild(metaSpan);

          const tag = document.createElement("span");
          tag.className = "candidate-tag";
          tag.textContent = isSelected ? "合格予定" : (isFull ? "上限到達" : "選択する");
          top.appendChild(left);
          top.appendChild(tag);

          const abLine = document.createElement("div");
          abLine.className = "candidate-ability";
          abLine.textContent = "能力値：" + cand.ability;

          const desc = document.createElement("div");
          desc.className = "candidate-desc";
          desc.textContent = cand.archetype.desc;

          body.appendChild(top);
          body.appendChild(abLine);
          body.appendChild(desc);
          btn.appendChild(av);
          btn.appendChild(body);

          btn.addEventListener("click", function () {
            if (isLocked) return;
            SoundEngine.unlockAndStart();
            SoundEngine.playSe("toggle");
            const pos = state.scoutSelectedIds.indexOf(cand.id);
            if (pos !== -1) state.scoutSelectedIds.splice(pos, 1);
            else if (state.scoutSelectedIds.length < maxSelectable) state.scoutSelectedIds.push(cand.id);
            renderScoutUI();
          });
          listEl.appendChild(btn);
        });
        el.scoutContainer.appendChild(listEl);

        const selectedCandidates = state.scoutCandidates.filter(function (c) {
          return state.scoutSelectedIds.indexOf(c.id) !== -1;
        });
        const summary = document.createElement("div");
        summary.className = "scout-summary";
        const summaryHead = document.createElement("div");
        summaryHead.className = "scout-summary-head";
        summaryHead.textContent = "現在の選択：" + selectedCount + "名 / 採用可能枠 " + maxSelectable + "名";
        const summaryNote = document.createElement("div");
        summaryNote.className = "scout-summary-note";
        summaryNote.textContent = selectedCount === 0
          ? "全員見送り：団結力が上昇しますが、若返りと話題性は見込めません。"
          : "合格候補：" + selectedCandidates.map(function (c) { return c.name; }).join("・") +
            " ／ 団結力の見込み " + formatSigned(estimateScoutUnity(selectedCandidates, ev.scoutConfig), "%") + "前後";
        summary.appendChild(summaryHead);
        summary.appendChild(summaryNote);
        el.scoutContainer.appendChild(summary);

        const confirmBtn = document.createElement("button");
        confirmBtn.type = "button";
        confirmBtn.className = "btn-primary";
        confirmBtn.textContent = selectedCount > 0 ? selectedCount + "名を合格させる（決定）" : "今回は全員見送る（決定）";
        confirmBtn.addEventListener("click", handleScoutConfirm);
        el.scoutContainer.appendChild(confirmBtn);
      }

      function handleScoutConfirm() {
        if (isLocked || !state.currentEvent || !state.currentEvent.isScout) return;
        isLocked = true;
        SoundEngine.unlockAndStart();
        el.scoutContainer.querySelectorAll("button").forEach(function (b) { b.disabled = true; });

        const ev = state.currentEvent;
        const cfg = ev.scoutConfig;
        const selectedCandidates = state.scoutCandidates.filter(function (c) {
          return state.scoutSelectedIds.indexOf(c.id) !== -1;
        });
        const prevFans = state.fans;
        const prevUnity = state.unity;
        let res;

        if (selectedCandidates.length === 0) {
          res = {
            isBad: false, headline: "慎重な判断により今回の採用を見送り", text: cfg.skipText,
            fanDelta: Math.round(prevFans * 0.04 + 120), unityDelta: 8, memberNote: "新規加入なし（現体制を維持）。"
          };
        } else {
          const added = addMembersFromCandidates(selectedCandidates);
          let rawFanDelta = 0;
          let rawUnityDelta = estimateScoutUnity(selectedCandidates, cfg);
          const stumbled = [];
          const shined = [];

          selectedCandidates.forEach(function (c) {
            const failChance = clamp(c.archetype.riskRate - (state.unity - 60) * 0.002, 0.03, 0.55);
            if (Math.random() < failChance) {
              stumbled.push(c.name);
              rawFanDelta -= Math.round(prevFans * 0.03 + 100);
              rawUnityDelta -= 4;
            } else {
              shined.push(c.name);
              rawFanDelta += Math.round((prevFans * c.archetype.fanRate + c.archetype.fanFlat) * (cfg.scaleBonus || 1));
            }
          });
          if (selectedCandidates.length >= 2 && shined.length > 0) {
            rawFanDelta = Math.round(rawFanDelta * (1 + 0.08 * (selectedCandidates.length - 1)));
          }

          const isBad = stumbled.length > shined.length || rawFanDelta <= 0;
          let headline, text;
          if (stumbled.length === 0) {
            headline = added.length + "名の新メンバーが順調に船出";
            text = formatMemberListBrief(added) + "の加入が好意的に迎えられ、グループの話題性とフレッシュさが大きく高まった。";
          } else if (shined.length > 0) {
            headline = "明暗が分かれた新体制のスタート";
            text = shined.join("・") + "が注目を集めた一方、" + stumbled.join("・") + "は適応に苦戦し、現場には緊張感が残った。";
          } else {
            headline = "期待した話題性が空振り・融合にも課題";
            text = "新加入の反響が伸び悩み、既存メンバーとの距離感も縮まらず苦しい立ち上がりとなった。";
          }
          res = {
            isBad: isBad, headline: headline, text: text, fanDelta: rawFanDelta, unityDelta: rawUnityDelta,
            memberNote: "新加入（" + added[0].gen + "期）：" + formatMemberListBrief(added) + "。"
          };
        }
        applyResolution(ev, res, prevFans, prevUnity);
      }

      function renderEvent() {
        state.phase = "event";
        const ev = state.currentEvent;
        el.eventCategory.textContent = ev.category;
        el.eventCategory.classList.toggle("badge-accent", Boolean(ev.isAlert));
        el.eventYearTag.textContent = state.year + "年の経営判断";
        el.eventTitle.textContent = ev.title;
        updateEventSceneImage(ev);
        renderEventSpotlight(ev);
        el.eventDesc.textContent = typeof ev.desc === "function" ? ev.desc(state) : ev.desc;

        if (ev.isScout) {
          el.choicesContainer.classList.add("hidden");
          el.choicesContainer.innerHTML = "";
          el.scoutContainer.classList.remove("hidden");
          renderScoutUI();
        } else {
          el.scoutContainer.classList.add("hidden");
          el.scoutContainer.innerHTML = "";
          el.choicesContainer.classList.remove("hidden");
          el.choicesContainer.innerHTML = "";
          ev.choices.forEach(function (choice, index) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "choice-btn";
            const titleSpan = document.createElement("span");
            titleSpan.className = "choice-title";
            titleSpan.textContent = (index + 1) + ". " + choice.title;
            const hintSpan = document.createElement("span");
            hintSpan.className = "choice-hint";
            hintSpan.textContent = choice.hint;
            btn.appendChild(titleSpan);
            btn.appendChild(hintSpan);
            btn.addEventListener("click", function () { handleChoice(index); });
            el.choicesContainer.appendChild(btn);
          });
        }

        el.eventCard.classList.remove("hidden");
        el.outcomeCard.classList.add("hidden");
        el.endCard.classList.add("hidden");
        updateStatusUI();
      }

      function evaluateEndConditions(explicitEnd) {
        if (explicitEnd) return explicitEnd;
        if (state.members.length === 0) {
          return { title: "メンバー不在により解散", reason: "活動を続けるメンバーがいなくなり、" + GROUP_NAME + "の歴史に幕を下ろした。" };
        }
        if (state.fans <= 0) {
          return { title: "支持基盤の喪失により解散", reason: "ファン数が尽き、" + GROUP_NAME + "の活動を継続することができなくなった。" };
        }
        if (state.unity <= 0) {
          return { title: "団結力の崩壊により解散", reason: "メンバー間の信頼関係が限界を迎え、" + GROUP_NAME + "としての活動継続が不可能となった。" };
        }
        if (state.slumpYears >= MAX_SLUMP_YEARS) {
          return {
            title: "長期不振により解散",
            reason: MAX_SLUMP_YEARS + "年連続でファン増加率が年+5%に届かず、業績不振のため" + GROUP_NAME + "の解散が決定した。"
          };
        }
        return null;
      }

      function applyResolution(ev, res, prevFans, prevUnity) {
        state.phase = "outcome";
        const avgAgeNow = getAverageAge(state.members);
        const avgAbilityNow = getAverageAbility(state.members);
        const ageMult = getAgeGrowthMultiplier(avgAgeNow);
        const abilityMult = getAbilityGrowthMultiplier(avgAbilityNow);
        let adjustedFanDelta = res.fanDelta;
        let agePenaltyApplied = false;

        if (adjustedFanDelta > 0) {
          adjustedFanDelta = Math.round(adjustedFanDelta * ageMult * abilityMult);
          if (ageMult < 0.999) agePenaltyApplied = true;
        }

        state.fans = Math.max(0, Math.round(prevFans + adjustedFanDelta));
        state.unity = clamp(Math.round(prevUnity + res.unityDelta), 0, 100);
        if (state.fans > state.peakFans) state.peakFans = state.fans;

        const actualFanDelta = state.fans - prevFans;
        const actualUnityDelta = state.unity - prevUnity;
        const growthRate = prevFans > 0 ? actualFanDelta / prevFans : 0;
        const isSlump = growthRate < SLUMP_GROWTH_THRESHOLD;

        if (!res.triggerEnd) {
          state.slumpYears = isSlump ? state.slumpYears + 1 : 0;
        }

        state.history.push(
          state.year + "年｜" + ev.title + "（ファン " + formatSigned(actualFanDelta, "人") + "／団結力 " + formatSigned(actualUnityDelta, "%") + "）"
        );
        state.pendingEnd = evaluateEndConditions(res.triggerEnd);

        const awakening = tryTriggerAwakening();
        if (awakening) {
          state.history.push(
            state.year + "年｜覚醒：" + awakening.member.name + "の能力が急成長（" + awakening.before + " → " + awakening.after + "）"
          );
          SoundEngine.playSe("awaken");
        } else if (state.pendingEnd || res.isBad) {
          SoundEngine.playSe("bad");
        } else {
          SoundEngine.playSe("good");
        }

        renderOutcome(ev, res, actualFanDelta, actualUnityDelta, growthRate, isSlump, agePenaltyApplied, ageMult, abilityMult, awakening);
        window.setTimeout(function () { isLocked = false; }, 180);
      }

      function handleChoice(choiceIndex) {
        if (isLocked || !state.currentEvent || state.currentEvent.isScout) return;
        isLocked = true;
        SoundEngine.unlockAndStart();
        el.choicesContainer.querySelectorAll("button").forEach(function (b) { b.disabled = true; });
        const ev = state.currentEvent;
        const prevFans = state.fans;
        const prevUnity = state.unity;
        applyResolution(ev, ev.choices[choiceIndex].resolve(state), prevFans, prevUnity);
      }

      function renderOutcome(ev, res, fanDelta, unityDelta, growthRate, isSlump, agePenaltyApplied, ageMult, abilityMult, awakening) {
        el.outcomeCategory.textContent = ev.category + "の結果";
        el.outcomeCategory.classList.toggle("badge-accent", Boolean(res.isBad || state.pendingEnd));
        el.outcomeYearTag.textContent = state.year + "年の年次報告";
        el.outcomeBox.classList.toggle("is-accent", Boolean(res.isBad || state.pendingEnd));
        el.outcomeHeadline.textContent = res.headline;
        el.outcomeText.textContent = res.text;

        if (awakening) {
          renderMemberAvatar(el.awakeningAvatar, awakening.member);
          el.awakeningTitle.textContent = awakening.member.name + "（" + awakening.member.age + "歳）の才能が一気に開花した";
          el.awakeningDesc.textContent =
            "日々の積み重ねが実を結び、表現力と存在感が劇的に向上。能力値が " +
            awakening.before + " → " + awakening.after + "（+" + awakening.gain + "）へ爆発的に上昇した。";
          el.awakeningBox.classList.remove("hidden");
        } else {
          el.awakeningBox.classList.add("hidden");
        }

        const pctText = (growthRate >= 0 ? "+" : "") + (growthRate * 100).toFixed(1) + "%";
        el.deltaFans.textContent = formatSigned(fanDelta, "人") + "（計 " + formatNumber(state.fans) + "人）";
        el.deltaFans.classList.toggle("is-warn", isSlump);

        let fansSub = "前年比 " + pctText + (isSlump ? "（不振判定）" : "（好調）");
        if (fanDelta > 0) {
          fansSub += " ／ 能力補正 " + Math.round(abilityMult * 100) + "%";
          if (agePenaltyApplied) fansSub += "・年齢補正 " + Math.round(ageMult * 100) + "%";
        }
        el.deltaFansSub.textContent = fansSub;

        el.deltaUnity.textContent = formatSigned(unityDelta, "%") + "（現在 " + state.unity + "%）";
        el.deltaUnity.classList.toggle("is-warn", unityDelta < 0 || state.unity <= 35);
        el.deltaUnitySub.textContent = getScandalRiskLabel(state.unity).text;

        el.memberStrip.innerHTML = "";
        const noteLine = document.createElement("div");
        noteLine.textContent = (res.memberNote ? res.memberNote + " " : "") +
          "現在の在籍：" + state.members.length + "名（平均能力 " + Math.round(getAverageAbility(state.members)) + "）";
        el.memberStrip.appendChild(noteLine);

        if (state.members.length > 0) {
          const avatarRow = document.createElement("div");
          avatarRow.className = "mini-avatar-row";
          state.members.forEach(function (m) {
            const pill = document.createElement("div");
            pill.className = "mini-member-pill";
            const av = document.createElement("div");
            av.className = "mini-avatar-wrap";
            renderMemberAvatar(av, m);
            const label = document.createElement("span");
            label.textContent = m.name + " " + m.age + "歳/能" + m.ability;
            pill.appendChild(av);
            pill.appendChild(label);
            avatarRow.appendChild(pill);
          });
          el.memberStrip.appendChild(avatarRow);
        }

        if (state.pendingEnd) {
          el.outcomeNotice.textContent = "解散決定：" + state.pendingEnd.title + " — " + state.pendingEnd.reason;
          el.outcomeNotice.classList.remove("hidden");
          el.nextYearBtn.textContent = "結果画面へ進む";
          el.nextYearBtn.classList.add("is-accent");
        } else {
          el.outcomeNotice.classList.add("hidden");
          el.nextYearBtn.textContent = (state.year + 1) + "年へ進む";
          el.nextYearBtn.classList.remove("is-accent");
        }

        el.nextYearBtn.disabled = false;
        el.eventCard.classList.add("hidden");
        el.outcomeCard.classList.remove("hidden");
        updateStatusUI();
      }

      function getManagerRank(peakFans, years) {
        if (peakFans >= 500000) return "評価 S｜時代を築いた伝説的マネージャー";
        if (peakFans >= 100000) return "評価 A｜全国区へ導いた一流マネージャー";
        if (peakFans >= 25000) return "評価 B｜確かな実績を残した敏腕マネージャー";
        if (peakFans >= 6000 || years >= 6) return "評価 C｜堅実にグループを支えたマネージャー";
        return "評価 D｜再起を期す新人マネージャー";
      }

      function generateResultImageDataUrl(endInfo, years, bestFans) {
        const canvas = document.createElement("canvas");
        canvas.width = 1200;
        canvas.height = 630;
        const c = canvas.getContext("2d");
        const fontFamily = '"Zen Kaku Gothic New", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';

        // Dark stage gradient background
        const bgGrad = c.createLinearGradient(0, 0, 1200, 630);
        bgGrad.addColorStop(0, "#0E1320");
        bgGrad.addColorStop(0.55, "#1E1626");
        bgGrad.addColorStop(1, "#121828");
        c.fillStyle = bgGrad;
        c.fillRect(0, 0, 1200, 630);

        // Softly blend hero artwork if loaded & same-origin
        try {
          const heroImg = document.getElementById("heroBannerImg");
          if (heroImg && heroImg.complete && heroImg.naturalWidth > 0 && heroImg.style.display !== "none") {
            c.save();
            c.globalAlpha = 0.22;
            c.drawImage(heroImg, 0, 0, 1200, 630);
            c.restore();
          }
        } catch (e) {}

        // Outer gold frame
        c.fillStyle = "rgba(18, 23, 36, 0.84)";
        c.fillRect(40, 40, 1120, 550);
        c.strokeStyle = "rgba(223, 189, 120, 0.55)";
        c.lineWidth = 2;
        c.strokeRect(40, 40, 1120, 550);

        // Top accent bar
        const topGrad = c.createLinearGradient(40, 40, 1160, 40);
        topGrad.addColorStop(0, "#DFBD78");
        topGrad.addColorStop(0.5, "#D94E67");
        topGrad.addColorStop(1, "#DFBD78");
        c.fillStyle = topGrad;
        c.fillRect(40, 40, 1120, 10);

        c.fillStyle = "#DFBD78";
        c.font = "700 22px " + fontFamily;
        c.fillText("【" + GAME_TITLE + "】  PRODUCE RESULT REPORT", 86, 106);

        c.fillStyle = "#FFFFFF";
        c.font = "700 44px " + fontFamily;
        c.fillText(GROUP_NAME + "  " + endInfo.title, 86, 170, 1028);

        c.fillStyle = "rgba(245, 242, 235, 0.78)";
        c.font = "600 24px " + fontFamily;
        c.fillText(getManagerRank(state.peakFans, years), 86, 214, 1028);

        // Peak fans highlight box
        c.fillStyle = "rgba(223, 189, 120, 0.10)";
        c.fillRect(86, 246, 1028, 152);
        c.fillStyle = "#DFBD78";
        c.fillRect(86, 246, 10, 152);

        c.fillStyle = "#DFBD78";
        c.font = "700 22px " + fontFamily;
        c.fillText("最大ファン数（PEAK FANS）", 126, 292);
        c.fillStyle = "#FFFFFF";
        c.font = "900 72px " + fontFamily;
        c.fillText(formatNumber(state.peakFans) + " 人", 126, 374, 940);

        [
          { label: "最終ファン数", value: formatNumber(state.fans) + " 人" },
          { label: "活動期間", value: START_YEAR + "年 - " + state.year + "年（" + years + "年間）" },
          { label: "自己ベスト", value: formatNumber(bestFans) + " 人" }
        ].forEach(function (item, idx) {
          const x = 86 + idx * 352;
          const y = 424;
          c.fillStyle = "rgba(255, 255, 255, 0.05)";
          c.fillRect(x, y, 324, 92);
          c.strokeStyle = "rgba(245, 242, 235, 0.18)";
          c.lineWidth = 1.5;
          c.strokeRect(x, y, 324, 92);
          c.fillStyle = "rgba(223, 189, 120, 0.85)";
          c.font = "600 18px " + fontFamily;
          c.fillText(item.label, x + 20, y + 32);
          c.fillStyle = "#FFFFFF";
          c.font = "700 25px " + fontFamily;
          c.fillText(item.value, x + 20, y + 72, 284);
        });

        const rosterSummaryText = state.members.length
          ? "最終在籍：" + state.members.slice(0, 6).map(function (m) { return m.name; }).join("・") + (state.members.length > 6 ? " ほか" : "")
          : "歴代在籍：" + state.former.length + "名";
        c.fillStyle = "rgba(245, 242, 235, 0.68)";
        c.font = "600 20px " + fontFamily;
        c.fillText(rosterSummaryText, 86, 558, 1028);

        try {
          return canvas.toDataURL("image/png");
        } catch (e) {
          // Tainted canvas fallback if opened via file://
          c.fillStyle = bgGrad;
          c.fillRect(0, 0, 1200, 630);
          return canvas.toDataURL("image/png");
        }
      }

      function buildShareText() {
        return "【" + GAME_TITLE + "】\n\n私が運営したアイドルグループ\"" + GROUP_NAME + "\"の最大ファン数は" + formatNumber(state.peakFans) + "人でした。\n" + SHARE_URL;
      }

      function dataUrlToBlob(dataUrl) {
        const parts = dataUrl.split(",");
        const mime = parts[0].match(/:(.*?);/)[1];
        const bin = window.atob(parts[1]);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return new Blob([arr], { type: mime });
      }

      function triggerImageDownload(dataUrl, filename) {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }

      async function handleShareX() {
        if (isLocked || !latestResultDataUrl) return;
        isLocked = true;
        SoundEngine.playSe("click");
        const shareText = buildShareText();
        const filename = "mywife_result_" + state.peakFans + ".png";

        try {
          const file = new File([dataUrlToBlob(latestResultDataUrl)], filename, { type: "image/png" });
          if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ text: shareText, files: [file] });
            el.shareFeedback.textContent = "共有メニューを開きました。";
            el.shareFeedback.classList.remove("hidden");
          } else {
            triggerImageDownload(latestResultDataUrl, filename);
            window.open("https://x.com/intent/tweet?text=" + encodeURIComponent(shareText), "_blank", "noopener,noreferrer");
            el.shareFeedback.textContent = "リザルト画像を保存し、Xの投稿画面を開きました。保存した画像を添付して投稿してください。";
            el.shareFeedback.classList.remove("hidden");
          }
        } catch (err) {
          if (!err || err.name !== "AbortError") {
            triggerImageDownload(latestResultDataUrl, filename);
            window.open("https://x.com/intent/tweet?text=" + encodeURIComponent(shareText), "_blank", "noopener,noreferrer");
            el.shareFeedback.textContent = "リザルト画像を保存し、Xの投稿画面を開きました。保存した画像を添付して投稿してください。";
            el.shareFeedback.classList.remove("hidden");
          }
        }
        window.setTimeout(function () { isLocked = false; }, 300);
      }

      function handleSaveImage() {
        if (isLocked || !latestResultDataUrl) return;
        isLocked = true;
        SoundEngine.playSe("click");
        triggerImageDownload(latestResultDataUrl, "mywife_result_" + state.peakFans + ".png");
        el.shareFeedback.textContent = "リザルト画像を保存しました。";
        el.shareFeedback.classList.remove("hidden");
        window.setTimeout(function () { isLocked = false; }, 250);
      }

      function renderEndScreen() {
        state.phase = "ended";
        SoundEngine.playSe("end");
        const endInfo = state.pendingEnd || { title: GROUP_NAME + " 解散", reason: GROUP_NAME + "の活動が終了した。" };
        const years = state.year - START_YEAR + 1;
        saveBestFans(state.peakFans);
        const bestFans = Math.max(loadBestFans(), state.peakFans);

        el.endRank.textContent = getManagerRank(state.peakFans, years);
        el.endTitle.textContent = endInfo.title;
        el.endReason.textContent = endInfo.reason;
        el.endFans.textContent = formatNumber(state.fans) + "人";
        el.endPeakFans.textContent = formatNumber(state.peakFans) + "人";
        el.endPeriod.textContent = START_YEAR + "年 - " + state.year + "年（" + years + "年間）";
        el.endBest.textContent = formatNumber(bestFans) + "人";

        latestResultDataUrl = generateResultImageDataUrl(endInfo, years, bestFans);
        el.resultPreviewImg.src = latestResultDataUrl;
        el.shareFeedback.classList.add("hidden");
        el.shareFeedback.textContent = "";

        el.historyList.innerHTML = "";
        state.history.forEach(function (entry) {
          const li = document.createElement("li");
          li.className = "history-item";
          li.textContent = entry;
          el.historyList.appendChild(li);
        });

        el.restartBtn.disabled = false;
        el.eventCard.classList.add("hidden");
        el.outcomeCard.classList.add("hidden");
        el.endCard.classList.remove("hidden");
        updateStatusUI();
      }

      // 年齢進行とメンバー個別の隠し成長・衰退処理（24歳まで増加・25歳から減少）
      function advanceYearMembers() {
        state.members.forEach(function (m) {
          m.age += 1;
          if (m.age <= GROWTH_MAX_AGE) {
            const gain = Math.max(1, m.growthPace + randInt(-1, 1));
            m.ability = clamp(m.ability + gain, ABILITY_MIN, ABILITY_MAX);
          } else {
            const drop = Math.max(1, m.declinePace + randInt(-1, 1));
            m.ability = clamp(m.ability - drop, ABILITY_MIN, ABILITY_MAX);
          }
        });
      }

      function handleNextYear() {
        if (isLocked) return;
        isLocked = true;
        SoundEngine.unlockAndStart();
        SoundEngine.playSe("click");
        el.nextYearBtn.disabled = true;

        if (state.pendingEnd) {
          renderEndScreen();
        } else {
          state.year += 1;
          advanceYearMembers();
          pickNextEvent();
          renderEvent();
        }
        window.setTimeout(function () { isLocked = false; }, 180);
      }

      function handleRestart() {
        if (isLocked) return;
        isLocked = true;
        SoundEngine.unlockAndStart();
        SoundEngine.playSe("click");
        el.restartBtn.disabled = true;
        initState();
        pickNextEvent();
        renderEvent();
        window.setTimeout(function () { isLocked = false; }, 180);
      }

      function handleSoundToggle() {
        if (isLocked) return;
        const next = !SoundEngine.isEnabled();
        SoundEngine.setEnabled(next);
        el.soundToggleBtn.textContent = next ? "♪ 音：ON" : "♪ 音：OFF";
        el.soundToggleBtn.setAttribute("aria-pressed", next ? "true" : "false");
        el.soundToggleBtn.classList.toggle("is-muted", !next);
        if (next) SoundEngine.playSe("click");
      }

      function openHelpModal() {
        if (isLocked) return;
        SoundEngine.playSe("click");
        el.rosterModal.classList.add("is-hidden");
        pendingGraduateMember = null;
        el.helpCloseBtn.textContent = hasStarted ? "閉じる" : "はじめる";
        el.helpModal.classList.remove("is-hidden");
      }

      function closeHelpModal() {
        if (isLocked) return;
        isLocked = true;
        hasStarted = true;
        SoundEngine.unlockAndStart();
        SoundEngine.playSe("click");
        el.helpModal.classList.add("is-hidden");
        window.setTimeout(function () { isLocked = false; }, 150);
      }

      function openRosterModal() {
        if (isLocked) return;
        SoundEngine.unlockAndStart();
        SoundEngine.playSe("click");
        el.helpModal.classList.add("is-hidden");
        pendingGraduateMember = null;
        renderRosterModal();
        el.rosterModal.classList.remove("is-hidden");
      }

      function closeRosterModal() {
        if (isLocked) return;
        isLocked = true;
        SoundEngine.playSe("click");
        pendingGraduateMember = null;
        el.rosterModal.classList.add("is-hidden");
        window.setTimeout(function () { isLocked = false; }, 150);
      }

      el.soundToggleBtn.addEventListener("click", handleSoundToggle);
      el.nextYearBtn.addEventListener("click", handleNextYear);
      el.restartBtn.addEventListener("click", handleRestart);
      el.shareXBtn.addEventListener("click", handleShareX);
      el.saveImgBtn.addEventListener("click", handleSaveImage);
      el.helpOpenBtn.addEventListener("click", openHelpModal);
      el.helpCloseBtn.addEventListener("click", closeHelpModal);
      el.rosterOpenBtn.addEventListener("click", openRosterModal);
      el.memberStatBtn.addEventListener("click", openRosterModal);
      el.rosterCloseBtn.addEventListener("click", closeRosterModal);
      el.gradCancelBtn.addEventListener("click", function () {
        if (isLocked) return;
        SoundEngine.playSe("click");
        pendingGraduateMember = null;
        renderRosterModal();
      });
      el.gradConfirmBtn.addEventListener("click", executeOfficeGraduation);
      el.helpModal.addEventListener("click", function (e) { if (e.target === el.helpModal) closeHelpModal(); });
      el.rosterModal.addEventListener("click", function (e) { if (e.target === el.rosterModal) closeRosterModal(); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
          if (!el.rosterModal.classList.contains("is-hidden")) closeRosterModal();
          else if (!el.helpModal.classList.contains("is-hidden")) closeHelpModal();
        }
      });

      initState();
      pickNextEvent();
      renderEvent();
    
})();
