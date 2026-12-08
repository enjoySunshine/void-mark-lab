import { Parser } from "htmlparser2";

function events(data, step) {
    const ev = [];
    let buf = "";
    function flush() {
        if (buf) {
            let shown = "";
            for (const ch of buf) {
                const c = ch.codePointAt(0);
                if (c === 0) shown += "\\0";
                else if (c === 0xfffd) shown += "\\uFFFD";
                else shown += ch;
            }
            ev.push(`T:"${shown}"`);
            buf = "";
        }
    }
    const handler = {
        onparserinit() {},
        onreset() {},
        onend() {},
        onerror() { flush(); ev.push("E"); },
        onclosetag(name) { flush(); ev.push(`C:${name}`); },
        onopentagname(name) { flush(); ev.push(`O:${name}`); },
        onattribute() {},
        onopentag() {},
        ontext(text) { buf += text; },
        oncomment() {},
        oncdatastart() {},
        oncdataend() {},
        oncommentend() {},
        onprocessinginstruction() {},
    };
    const parser = new Parser(handler, { decodeEntities: true });
    if (!step) parser.end(data);
    else {
        for (let i = 0; i < data.length; i += step) parser.write(data.slice(i, i + step));
        parser.end();
    }
    flush();
    return ev.join(" ");
}

const samples = [
    ["plain", "a\u0000b"],
    ["two", "a\u0000\u0000b"],
    ["only", "\u0000"],
    ["para", "<p>a\u0000b</p>"],
    ["code", "<script>a\u0000b</script>"],
    ["keep", "ab"],
    ["amp", "<p>a&amp;b</p>"],
    ["tail", "ab\u0000"],
];

for (const [name, data] of samples) {
    const page = events(data, 0);
    const one = events(data, 1) === page ? 1 : 0;
    const trip = events(data, 3) === page ? 1 : 0;
    console.log(name, "page", page, "one", one, "trip", trip);
}
