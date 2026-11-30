import { ImportClient } from "@/components/ImportClient";
import { PageHelp } from "@/components/PageHelp";
import { proGate } from "@/components/ProGate";
import { getBase, getCategoryHints } from "@/lib/data";

export default async function Importar() {
  const gate = await proGate("Importar extrato", "Traga os lançamentos do banco (CSV e OFX) sem digitar nada e sem duplicar.");
  if (gate) return gate;
  const [{ accounts, categories }, hints] = await Promise.all([getBase(), getCategoryHints()]);
  return (
    <>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Importar extrato</h1>
        <p className="mt-1 text-sm text-muted">Traga os lançamentos do banco sem digitar nada.</p>
      </header>

      <PageHelp>
        <ul>
          <li>No app ou site do banco, baixe o <b>extrato</b> em formato <b>OFX</b> ou <b>CSV</b> (às vezes aparece como “exportar” ou “Money/Quicken”).</li>
          <li>Envie o arquivo aqui, confira as categorias sugeridas e confirme.</li>
          <li>O que já foi importado ou lançado à mão vem <b>desmarcado</b>, então dá para importar o mesmo período sem duplicar.</li>
        </ul>
      </PageHelp>
      {accounts.length === 0 ? (
        <p className="rounded-xl bg-raised px-4 py-3 text-sm text-soft">Crie uma conta antes de importar.</p>
      ) : (
        <ImportClient
          accounts={accounts.map((a) => ({ id: a.id, name: a.name }))}
          categories={categories.map((c) => ({ id: c.id, name: c.name, kind: c.kind }))}
          hints={hints}
        />
      )}
    </>
  );
}
