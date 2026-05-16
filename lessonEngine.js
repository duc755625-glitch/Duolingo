(function () {
    'use strict';

    const LessonEngine = (function () {
        const SUBJECTS = [
            { id: 'math', name: 'Math', icon: '➗' },
            { id: 'physics', name: 'Physics', icon: '⚛️' },
            { id: 'chemistry', name: 'Chemistry', icon: '🧪' },
            { id: 'biology', name: 'Biology', icon: '🧬' },
            { id: 'english', name: 'English', icon: '✍️' },
            { id: 'history', name: 'History', icon: '🏛️' },
            { id: 'geography', name: 'Geography', icon: '🗺️' },
            { id: 'programming', name: 'Programming', icon: '⌨️' },
        ];

        // MVP: Chapters -> Lessons -> Quiz content (real interactive question sets)
        const EXERCISES = {
            math: [
                {
                    id: 'math-ch1',
                    title: 'Chapter 1: Numbers & Patterns',
                    lessons: [
                        { id: 'math-l1', title: 'Fractions', difficulty: 'easy', xpBase: 45, coinsBase: 10, quizId: 'math-fractions-quiz1' },
                        { id: 'math-l2', title: 'Linear Expressions', difficulty: 'medium', xpBase: 70, coinsBase: 15, quizId: 'math-expr-quiz1' },
                    ]
                }
            ],
            physics: [
                {
                    id: 'phys-ch1',
                    title: 'Chapter 1: Motion Basics',
                    lessons: [
                        { id: 'phys-l1', title: 'Speed & Velocity', difficulty: 'easy', xpBase: 50, coinsBase: 12, quizId: 'phys-speed-quiz1' },
                    ]
                }
            ],
            chemistry: [
                {
                    id: 'chem-ch1',
                    title: 'Chapter 1: Atoms & Bonds',
                    lessons: [
                        { id: 'chem-l1', title: 'Atomic Structure', difficulty: 'easy', xpBase: 52, coinsBase: 12, quizId: 'chem-structure-quiz1' },
                    ]
                }
            ],
            biology: [
                {
                    id: 'bio-ch1',
                    title: 'Chapter 1: Cells',
                    lessons: [
                        { id: 'bio-l1', title: 'Cell Functions', difficulty: 'easy', xpBase: 48, coinsBase: 11, quizId: 'bio-cells-quiz1' },
                    ]
                }
            ],
            english: [
                {
                    id: 'eng-ch1',
                    title: 'Chapter 1: Grammar',
                    lessons: [
                        { id: 'eng-l1', title: 'Tenses', difficulty: 'easy', xpBase: 46, coinsBase: 10, quizId: 'eng-tenses-quiz1' },
                    ]
                }
            ],
            history: [
                {
                    id: 'his-ch1',
                    title: 'Chapter 1: Ancient Worlds',
                    lessons: [
                        { id: 'his-l1', title: 'Early Civilizations', difficulty: 'easy', xpBase: 47, coinsBase: 10, quizId: 'his-civ-quiz1' },
                    ]
                }
            ],
            geography: [
                {
                    id: 'geo-ch1',
                    title: 'Chapter 1: Maps',
                    lessons: [
                        { id: 'geo-l1', title: 'Continents', difficulty: 'easy', xpBase: 44, coinsBase: 10, quizId: 'geo-continents-quiz1' },
                    ]
                }
            ],
            programming: [
                {
                    id: 'prog-ch1',
                    title: 'Chapter 1: JavaScript Foundations',
                    lessons: [
                        { id: 'prog-l1', title: 'Variables & Types', difficulty: 'easy', xpBase: 55, coinsBase: 14, quizId: 'prog-vars-quiz1' },
                        { id: 'prog-l2', title: 'Functions', difficulty: 'medium', xpBase: 75, coinsBase: 18, quizId: 'prog-func-quiz1' },
                    ]
                }
            ],
        };

        const QUIZZES = {
            'math-fractions-quiz1': {
                id: 'math-fractions-quiz1',
                subject: 'math',
                questions: [
                    { type: 'mcq', prompt: 'Which fraction equals 0.5?', choices: ['1/2', '2/3', '3/4', '1/4'], answer: '1/2' },
                    { type: 'tf', prompt: 'True or False: 3/4 is greater than 2/3.', answer: true },
                    { type: 'fill', prompt: 'Fill in the blank: 1/3 + 1/3 = ___', answer: '2/3' },
                ]
            },
            'math-expr-quiz1': {
                id: 'math-expr-quiz1',
                subject: 'math',
                questions: [
                    { type: 'mcq', prompt: 'Simplify: 3x + 2x = ?', choices: ['5x', 'x+5', '6x', '3x'], answer: '5x' },
                    { type: 'fill', prompt: 'If x=4, what is 2x+1?', answer: '9' },
                    { type: 'mcq', prompt: 'Which is an algebraic expression?', choices: ['7', 'x+3', '5=2', 'x is good'], answer: 'x+3' },
                ]
            },
            'phys-speed-quiz1': {
                id: 'phys-speed-quiz1',
                subject: 'physics',
                questions: [
                    { type: 'mcq', prompt: 'Speed is...', choices: ['Distance / time', 'Displacement / time', 'Time / distance', 'Only direction'], answer: 'Distance / time' },
                    { type: 'tf', prompt: 'Velocity includes direction. True or False?', answer: true },
                    { type: 'fill', prompt: 'A car travels 120 meters in 6 seconds. Speed = ___ m/s', answer: '20' },
                ]
            },
            'chem-structure-quiz1': {
                id: 'chem-structure-quiz1',
                subject: 'chemistry',
                questions: [
                    { type: 'mcq', prompt: 'The nucleus is made mostly of...', choices: ['Electrons', 'Protons and neutrons', 'Neutrons and photons', 'Quarks only'], answer: 'Protons and neutrons' },
                    { type: 'tf', prompt: 'An element is defined by its number of protons. True or False?', answer: true },
                    { type: 'fill', prompt: 'Carbon’s atomic number is 6, meaning it has ___ protons.', answer: '6' },
                ]
            },
            'bio-cells-quiz1': {
                id: 'bio-cells-quiz1',
                subject: 'biology',
                questions: [
                    { type: 'mcq', prompt: 'The mitochondria are often called the...', choices: ['Powerhouse of the cell', 'Building block', 'DNA storage', 'Cell wall'], answer: 'Powerhouse of the cell' },
                    { type: 'tf', prompt: 'Ribosomes help make proteins. True or False?', answer: true },
                    { type: 'fill', prompt: 'Plant cells have chloroplasts for ___', answer: 'photosynthesis' },
                ]
            },
            'eng-tenses-quiz1': {
                id: 'eng-tenses-quiz1',
                subject: 'english',
                questions: [
                    { type: 'mcq', prompt: 'Choose the correct sentence.', choices: ['She goes to school yesterday.', 'She went to school yesterday.', 'She went school yesterday.', 'She going to school yesterday.'], answer: 'She went to school yesterday.' },
                    { type: 'tf', prompt: 'The past tense usually describes actions that already happened. True or False?', answer: true },
                    { type: 'fill', prompt: 'In “I have ___ finished my homework.” fill: “already”', answer: 'already' },
                ]
            },
            'his-civ-quiz1': {
                id: 'his-civ-quiz1',
                subject: 'history',
                questions: [
                    { type: 'mcq', prompt: 'Which civilization built the pyramids?', choices: ['Romans', 'Ancient Egyptians', 'Mongols', 'Vikings'], answer: 'Ancient Egyptians' },
                    { type: 'tf', prompt: 'The Silk Road connected East Asia and the Mediterranean. True or False?', answer: true },
                    { type: 'fill', prompt: 'The Greek city-states were known as ___', answer: 'polis' },
                ]
            },
            'geo-continents-quiz1': {
                id: 'geo-continents-quiz1',
                subject: 'geography',
                questions: [
                    { type: 'mcq', prompt: 'How many continents are commonly taught in school?', choices: ['5', '6', '7', '8'], answer: '7' },
                    { type: 'tf', prompt: 'Australia is a continent. True or False?', answer: true },
                    { type: 'fill', prompt: 'Which ocean is between the Americas and Asia?', answer: 'Pacific' },
                ]
            },
            'prog-vars-quiz1': {
                id: 'prog-vars-quiz1',
                subject: 'programming',
                questions: [
                    { type: 'mcq', prompt: 'Which keyword declares a block-scoped variable in modern JS?', choices: ['var', 'let', 'const is not', 'begin'], answer: 'let' },
                    { type: 'tf', prompt: 'typeof null is “object” in JavaScript. True or False?', answer: true },
                    { type: 'fill', prompt: 'In JavaScript, “x = 3” without var/let/const creates a global ___', answer: 'variable' },
                ]
            },
            'prog-func-quiz1': {
                id: 'prog-func-quiz1',
                subject: 'programming',
                questions: [
                    { type: 'mcq', prompt: 'A function can...', choices: ['Return values', 'Change all variables magically', 'Never take parameters', 'Only run once'], answer: 'Return values' },
                    { type: 'tf', prompt: 'Parameters are values a function expects when called. True or False?', answer: true },
                    { type: 'fill', prompt: 'The “return” keyword is used to ___ from a function.', answer: 'exit' },
                ]
            },
        };

        const listAllLessons = () => {
            const lessons = [];
            for (const subject of SUBJECTS) {
                const chapters = EXERCISES[subject.id] || [];
                chapters.forEach(ch => {
                    (ch.lessons || []).forEach((l, idx) => {
                        lessons.push({
                            subjectId: subject.id,
                            subjectName: subject.name,
                            chapterId: ch.id,
                            chapterTitle: ch.title,
                            lessonId: l.id,
                            title: `${l.title}`,
                            difficulty: l.difficulty,
                            xpBase: l.xpBase,
                            coinsBase: l.coinsBase,
                            quizId: l.quizId
                        });
                    });
                });
            }
            return lessons;
        };

        const isLessonUnlocked = (user, lesson) => {
            // Simple infinite scaling rule based on level and lesson index within its subject
            const all = listAllLessons().filter(x => x.subjectId === lesson.subjectId);
            const idx = all.findIndex(x => x.lessonId === lesson.lessonId);
            const base = 1 + idx * 3;
            const diffBonus = lesson.difficulty === 'medium' ? 1 : (lesson.difficulty === 'hard' ? 2 : 0);
            const needLevel = base + diffBonus;
            return user.economy.level >= needLevel;
        };

        const getLessonById = (lessonId) => {
            const all = listAllLessons();
            return all.find(x => x.lessonId === lessonId) || null;
        };

        const getQuiz = (quizId) => QUIZZES[quizId] || null;

        const scoreQuiz = ({ lesson, quiz, answers }) => {
            const total = quiz.questions.length;
            let correct = 0;
            let wrong = 0;

            let perfect = true;
            let bestCombo = 0;
            let combo = 0;

            quiz.questions.forEach((q, i) => {
                const userAns = answers[i];
                let ok = false;
                if (q.type === 'tf' || q.type === 'mcq') {
                    ok = userAns === q.answer;
                } else if (q.type === 'fill') {
                    ok = String(userAns || '').trim().toLowerCase() === String(q.answer).trim().toLowerCase();
                }
                if (ok) {
                    correct += 1;
                    combo += 1;
                    bestCombo = Math.max(bestCombo, combo);
                } else {
                    wrong += 1;
                    combo = 0;
                    perfect = false;
                }
            });

            const scorePercent = total > 0 ? correct / total : 0;
            const accuracy = scorePercent;

            return { total, correct, wrong, perfect, bestCombo, scorePercent, accuracy };
        };

        const renderQuiz = ({ container, lesson, quiz, onFinish }) => {
            const doc = document;
            container.innerHTML = '';

            const wrapper = doc.createElement('div');
            wrapper.className = 'card pad2';
            wrapper.innerHTML = `
                <div class="row between wrap" style="gap:12px">
                    <div>
                        <div class="sectionTitle">Quiz • ${lesson.subjectName}</div>
                        <div style="font-weight:1000; margin-top:4px">${lesson.title}</div>
                        <div class="smallMuted" style="margin-top:6px">${quiz.questions.length} questions • Combo rewards on streak</div>
                    </div>
                    <div class="chip">Difficulty: ${lesson.difficulty}</div>
                </div>
                <div class="hr"></div>
                <div id="quizArea" class="stack" style="gap:12px"></div>
                <div class="row wrap between" style="gap:10px; margin-top:12px">
                    <button class="btn btnSmall" type="button" id="quitBtn">Quit</button>
                    <div class="grow"></div>
                    <div class="row" style="gap:10px; align-items:center">
                        <div class="smallMuted" id="qProgress">1/${quiz.questions.length}</div>
                        <button class="btn btnSmall btnPrimary" type="button" id="nextBtn" disabled>Next</button>
                    </div>
                </div>
            `;

            container.appendChild(wrapper);

            let idx = 0;
            const answers = [];
            for (let i = 0; i < quiz.questions.length; i++) answers.push(null);

            const quizArea = wrapper.querySelector('#quizArea');
            const qProgress = wrapper.querySelector('#qProgress');
            const nextBtn = wrapper.querySelector('#nextBtn');
            const quitBtn = wrapper.querySelector('#quitBtn');

            quitBtn.onclick = () => {
                wrapper.remove();
                onFinish(null);
            };

            const state = {
                justEvaluated: false,
            };

            const renderQuestion = () => {
                state.justEvaluated = false;
                nextBtn.disabled = true;
                quizArea.innerHTML = '';

                const q = quiz.questions[idx];
                qProgress.textContent = `${idx + 1}/${quiz.questions.length}`;

                const card = doc.createElement('div');
                card.className = 'card pad2';
                card.style.background = 'rgba(255,255,255,.05)';
                card.style.boxShadow = 'none';

                if (q.type === 'mcq') {
                    const opts = q.choices || [];
                    card.innerHTML = `
                        <div style="font-weight:950; line-height:1.35">${q.prompt}</div>
                        <div class="hr"></div>
                        <div id="mcqOpts" class="stack" style="gap:10px"></div>
                    `;
                    quizArea.appendChild(card);
                    const optsEl = card.querySelector('#mcqOpts');

                    opts.forEach((c) => {
                        const b = doc.createElement('button');
                        b.type = 'button';
                        b.className = 'btn';
                        b.textContent = c;
                        b.style.width = '100%';
                        b.onclick = () => {
                            const current = c;
                            // set selection but don't evaluate until "Next"
                            if (state.justEvaluated) return;
                            answers[idx] = current;
                            // immediate feedback
                            const ok = current === q.answer;
                            if (ok) {
                                window.AudioFX.play('correct');
                                window.UIFX.toast('Correct!', 'Combo +1', 'good', 1400);
                                b.style.borderColor = 'rgba(34,197,94,.75)';
                            } else {
                                window.AudioFX.play('wrong');
                                window.UIFX.toast('Wrong', 'Try again next quiz', 'bad', 1600);
                                b.style.borderColor = 'rgba(251,113,133,.75)';
                            }
                            state.justEvaluated = true;
                            nextBtn.disabled = false;
                        };
                        optsEl.appendChild(b);
                    });
                } else if (q.type === 'tf') {
                    card.innerHTML = `
                        <div style="font-weight:950; line-height:1.35">${q.prompt}</div>
                        <div class="hr"></div>
                        <div class="row wrap" style="gap:10px">
                            <button class="btn btnGood grow" type="button" id="tfTrue">True</button>
                            <button class="btn btnBad grow" type="button" id="tfFalse">False</button>
                        </div>
                    `;
                    quizArea.appendChild(card);

                    const trueBtn = card.querySelector('#tfTrue');
                    const falseBtn = card.querySelector('#tfFalse');
                    const set = (val) => {
                        if (state.justEvaluated) return;
                        answers[idx] = val;
                        const ok = val === q.answer;
                        if (ok) {
                            window.AudioFX.play('correct');
                            window.UIFX.toast('Correct!', 'Nice!', 'good', 1300);
                        } else {
                            window.AudioFX.play('wrong');
                            window.UIFX.toast('Wrong', 'Nope!', 'bad', 1400);
                        }
                        state.justEvaluated = true;
                        nextBtn.disabled = false;
                    };
                    trueBtn.onclick = () => set(true);
                    falseBtn.onclick = () => set(false);
                } else if (q.type === 'fill') {
                    card.innerHTML = `
                        <div style="font-weight:950; line-height:1.35">${q.prompt}</div>
                        <div class="hr"></div>
                        <label>
                            <div class="smallMuted" style="margin-bottom:8px">Your answer</div>
                            <input class="input" id="fillInput" placeholder="Type here..." />
                        </label>
                        <div class="row wrap" style="gap:10px; margin-top:12px">
                            <button class="btn btnPrimary grow" type="button" id="checkBtn">Check</button>
                        </div>
                        <div class="smallMuted" id="fillHint" style="margin-top:10px"></div>
                    `;
                    quizArea.appendChild(card);

                    const input = card.querySelector('#fillInput');
                    const hint = card.querySelector('#fillHint');
                    const checkBtn = card.querySelector('#checkBtn');

                    input.onkeydown = (e) => {
                        if (e.key === 'Enter') checkBtn.click();
                    };

                    checkBtn.onclick = () => {
                        if (state.justEvaluated) return;
                        const val = input.value;
                        answers[idx] = val;

                        const ok = String(val || '').trim().toLowerCase() === String(q.answer).trim().toLowerCase();
                        if (ok) {
                            window.AudioFX.play('correct');
                            window.UIFX.toast('Correct!', 'Combo +1', 'good', 1400);
                            hint.textContent = '✅ Looks good!';
                        } else {
                            window.AudioFX.play('wrong');
                            window.UIFX.toast('Wrong', 'That answer didn’t match', 'bad', 1600);
                            hint.textContent = '❌ Not quite.';
                        }
                        state.justEvaluated = true;
                        nextBtn.disabled = false;
                    };
                } else {
                    card.innerHTML = `<div class="smallMuted">Unsupported question type.</div>`;
                    quizArea.appendChild(card);
                }
            };

            nextBtn.onclick = () => {
                if (nextBtn.disabled) return;
                if (idx < quiz.questions.length - 1) {
                    idx += 1;
                    renderQuestion();
                } else {
                    // finish
                    const result = scoreQuiz({ lesson, quiz, answers });
                    window.AudioFX.play(result.perfect ? 'levelup' : 'coin');
                    window.UIFX.confetti({ count: result.perfect ? 55 : 26, tone: result.perfect ? 'good' : 'warn' });
                    onFinish(result, answers);
                }
            };

            // start
            renderQuestion();
        };

        return {
            SUBJECTS,
            EXERCISES,
            QUIZZES,
            listAllLessons,
            getLessonById,
            getQuiz,
            isLessonUnlocked,
            scoreQuiz,
            renderQuiz
        };
    })();

    window.LessonEngine = LessonEngine;
})();
