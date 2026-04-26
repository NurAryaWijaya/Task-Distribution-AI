function generateInputs() {
    let members = parseInt(document.getElementById("members").value);
    let container = document.getElementById("names");

    container.innerHTML = "";

    for (let i = 0; i < members; i++) {
        container.innerHTML += `
            <input type="text" placeholder="Nama Anggota ${i + 1}" class="name">
        `;
    }
}

let questionCount = 0;

function addQuestion() {
    questionCount++;

    document.getElementById("questions").innerHTML += `
        <div class="question">
            <label>Soal ${questionCount}</label>
            <input type="number" placeholder="Bobot (%)" class="weight">
        </div>
    `;
}

// shuffle
function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
}

// fairness
function calcFairness(people) {
    let totals = people.map(p => p.total);
    let avg = totals.reduce((a,b)=>a+b,0) / totals.length;

    let variance = totals.reduce((s,t)=>s+Math.pow(t-avg,2),0)/totals.length;
    return Math.max(0, 100 - Math.sqrt(variance));
}

// assign AI
function assignTask(people, task) {
    let best = null;
    let bestScore = Infinity;

    let ideal = 100 / people.length;

    people.forEach(p => {

        let same = p.tasks.some(t => t.questionId === task.questionId);
        let penaltySame = same ? 999 : 0;

        let newTotal = p.total + task.weight;

        let score =
            Math.abs(newTotal - ideal) * 2 +
            p.tasks.length +
            penaltySame;

        if (score < bestScore) {
            bestScore = score;
            best = p;
        }
    });

    best.tasks.push(task);
    best.total += task.weight;
}

// FIX orang kosong
function fixEmpty(people) {

    let empty = people.filter(p => p.tasks.length === 0);

    empty.forEach(e => {

        let richest = people
            .filter(p => p !== e)
            .sort((a,b)=>b.total-a.total)[0];

        if (!richest || richest.tasks.length === 0) return;

        let t = richest.tasks.pop();
        richest.total -= t.weight;

        let half = t.weight / 2;

        let t1 = {...t, weight: half};
        let t2 = {...t, weight: half};

        richest.tasks.push(t1);
        richest.total += half;

        e.tasks.push(t2);
        e.total += half;
    });
}

function generate() {

    let names = [...document.querySelectorAll(".name")].map(n => n.value || "Anonim");
    let weights = [...document.querySelectorAll(".weight")].map(w => parseFloat(w.value));

    let people = names.map(n => ({
        name: n,
        total: 0,
        tasks: []
    }));

    let questions = [];

    weights.forEach((w,i)=>{
        if(!isNaN(w) && w>0){
            questions.push({
                id:i+1,
                weight:w
            });
        }
    });

    if(questions.length===0) return alert("isi soal");

    let total = questions.reduce((a,b)=>a+b.weight,0);
    if(total!==100) return alert("harus 100%");

    // build task kecil
    let tasks = [];

    let ideal = 100 / people.length;

    questions.forEach(q=>{
        let n = Math.ceil(q.weight / ideal);
        let part = q.weight / n;

        for(let i=0;i<n;i++){
            tasks.push({
                name:`Soal ${q.id}`,
                weight:part,
                questionId:q.id
            });
        }
    });

    shuffle(people);
    shuffle(tasks);

    let ITER = 200;
    let bestScore = -Infinity;
    let best = null;

    for(let i=0;i<ITER;i++){

        let temp = people.map(p=>({
            name:p.name,
            total:0,
            tasks:[]
        }));

        let t = [...tasks];
        shuffle(t);
        shuffle(temp);

        // awal 1 per orang
        for(let j=0;j<temp.length && j<t.length;j++){
            temp[j].tasks.push({...t[j]});
            temp[j].total += t[j].weight;
        }

        for(let j=temp.length;j<t.length;j++){
            assignTask(temp,t[j]);
        }

        let score = calcFairness(temp);

        if(score>bestScore){
            bestScore=score;
            best=temp;
        }
    }

    fixEmpty(best);

    // OUTPUT HUMANIZED
    let html = `<h3>Hasil Pembagian:</h3>`;
    html += `<p><b>Fairness:</b> ${bestScore.toFixed(2)}%</p>`;

    best.forEach(p=>{

        let main = p.tasks[0];
        let others = p.tasks.slice(1);

        let text = `${main.name} (${main.weight.toFixed(1)}%)`;

        if(others.length>0){
            text += " dan bantu " +
                others.map(t=>`${t.name} (${t.weight.toFixed(1)}%)`).join(", ");
        }

        html += `<p><b>${p.name}</b> (${p.total.toFixed(1)}%)<br>${text}</p>`;
    });

    document.getElementById("output").innerHTML = html;
}