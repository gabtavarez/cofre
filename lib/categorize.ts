/** Categorização automática: regras do usuário primeiro, depois palavras-chave conhecidas casadas com o nome das categorias. */

export type Rule = { keyword: string; category_id: string };
export type CatLite = { id: string; name: string; kind: "expense" | "income" };

export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// [palavras na descrição, trecho do nome da categoria]
const DEFAULTS: [string[], RegExp, "expense" | "income"][] = [
  [["ifood", "rappi", "restaurante", "lanchonete", "padaria", "pizzaria", "hamburguer", "mcdonald", "burger king", "outback", "cafe", "sorveteria", "acai"], /aliment|restaur|comida/, "expense"],
  [["mercado", "supermercado", "atacadao", "carrefour", "assai", "extra", "dia ", "hortifruti", "sacolao", "acougue"], /mercado|supermerc|compras|aliment/, "expense"],
  [["uber", "99app", "99 pop", "99pop", "cabify", "posto", "shell", "ipiranga", "combustivel", "gasolina", "estacionamento", "pedagio", "sem parar", "onibus", "metro", "bilhete unico"], /transport|carro|combust|veicul/, "expense"],
  [["netflix", "spotify", "disney", "hbo", "max ", "prime video", "amazon prime", "youtube premium", "deezer", "icloud", "google one", "apple", "claude", "chatgpt", "openai", "assinatura", "psn", "xbox", "steam", "ea "], /assinatura|streaming|servico/, "expense"],
  [["aluguel", "condominio", "iptu", "energia", "luz", "enel", "cpfl", "agua", "sabesp", "internet", "vivo", "claro", "tim ", "oi ", "gas "], /moradia|casa|contas|habita/, "expense"],
  [["farmacia", "drogaria", "drogasil", "pacheco", "raia", "unimed", "plano de saude", "consulta", "dentista", "medico", "exame", "hospital"], /saude|farmac/, "expense"],
  [["faculdade", "mensalidade", "curso", "udemy", "alura", "escola", "livro"], /educa|estudo|faculdade/, "expense"],
  [["cinema", "ingresso", "show", "bar ", "balada", "viagem", "hotel", "airbnb", "decolar", "latam", "gol ", "azul"], /lazer|diversao|viagem|entreten/, "expense"],
  [["salario", "folha", "pagamento salario", "13o", "decimo terceiro", "adiantamento"], /salario|renda|trabalho|receita/, "income"],
  [["freela", "freelance", "pix recebido", "servico prestado"], /freela|extra|renda|receita/, "income"],
  [["rendimento", "dividendo", "juros", "cdb", "tesouro"], /rendiment|invest/, "income"],
];

/** Devolve o id da categoria sugerida para a descrição, ou null. */
export function suggestCategory(description: string, kind: "expense" | "income", rules: Rule[], cats: CatLite[]): string | null {
  const d = ` ${norm(description)} `;
  if (d.trim() === "") return null;
  const valid = new Set(cats.filter((c) => c.kind === kind).map((c) => c.id));
  // 1) regras do usuário (a mais longa vence)
  const mine = rules
    .filter((r) => valid.has(r.category_id) && d.includes(norm(r.keyword)))
    .sort((a, b) => b.keyword.length - a.keyword.length)[0];
  if (mine) return mine.category_id;
  // 2) padrões conhecidos → categoria cujo nome combine
  for (const [words, namePattern, k] of DEFAULTS) {
    if (k !== kind) continue;
    if (!words.some((w) => d.includes(` ${w.trim()}`) && (w.endsWith(" ") ? d.includes(` ${w}`) : true))) continue;
    const cat = cats.find((c) => c.kind === kind && namePattern.test(norm(c.name)));
    if (cat) return cat.id;
  }
  return null;
}
