import type { Metadata } from "next";
import { ContactLine, LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Política de privacidade · Mymony" };

export default function Privacidade() {
  return (
    <LegalPage title="Política de privacidade" updated="29 de novembro de 2026">
      <p>Esta política explica quais dados o Mymony coleta, para que usa e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).</p>

      <h2>1. Dados que coletamos</h2>
      <ul>
        <li><b>Conta:</b> e-mail e senha (guardada de forma criptografada pelo provedor de autenticação) ou identificação básica do login com Google.</li>
        <li><b>Dados financeiros que você registra:</b> contas, saldos, lançamentos, categorias, metas, dívidas, investimentos, lista de desejos, notas e preferências. Importações de extrato (CSV/OFX) são lidas para criar lançamentos.</li>
        <li><b>Pagamentos do plano Pro:</b> o plano escolhido, o valor, o status e o identificador do pagamento. Dados do cartão ou do Pix ficam com o Mercado Pago; nós não os recebemos.</li>
        <li><b>Técnicos:</b> dados básicos de acesso e erros gerados pela hospedagem, necessários para segurança e funcionamento.</li>
      </ul>

      <h2>2. Para que usamos</h2>
      <ul>
        <li>Fornecer o serviço: mostrar, calcular e guardar os seus dados financeiros.</li>
        <li>Processar a compra do Pro e liberar o acesso.</li>
        <li>Enviar avisos por e-mail (vencimentos, limites, saldo) <b>somente se você ativar</b> em Alertas.</li>
        <li>Segurança, prevenção a fraudes e melhoria do serviço.</li>
      </ul>
      <p>As bases legais são a execução do contrato (o serviço que você usa), o seu consentimento (como os alertas por e-mail) e o legítimo interesse em manter o serviço seguro.</p>

      <h2>3. Com quem compartilhamos</h2>
      <p>Não vendemos seus dados e não os usamos para publicidade. Usamos prestadores que processam dados em nosso nome:</p>
      <ul>
        <li><b>Supabase:</b> banco de dados e autenticação.</li>
        <li><b>Vercel:</b> hospedagem do aplicativo.</li>
        <li><b>Mercado Pago:</b> processamento dos pagamentos.</li>
        <li><b>Google:</b> login com Google, se você escolher essa opção.</li>
        <li><b>Resend:</b> envio dos e-mails de alerta, se você ativar.</li>
      </ul>
      <p>Alguns desses prestadores armazenam dados fora do Brasil, com medidas de segurança adequadas. Se você compartilhar a conta com outra pessoa, ela terá acesso aos mesmos dados. Também podemos divulgar dados quando a lei exigir.</p>

      <h2>4. Por quanto tempo guardamos</h2>
      <p>Enquanto a sua conta existir. Ao pedir a exclusão, apagamos os seus dados financeiros e de conta, exceto o que formos obrigados a manter por lei (por exemplo, registros de pagamento para fins fiscais e de defesa em disputas).</p>

      <h2>5. Seus direitos</h2>
      <p>Você pode pedir: confirmação de que tratamos seus dados, acesso, correção, anonimização ou exclusão, portabilidade, informação sobre compartilhamento e revogação do consentimento. Parte disso você faz sozinho no app (editar e apagar lançamentos, exportar para Excel/CSV, desligar alertas). Para o restante, fale com a gente: <ContactLine />.</p>

      <h2>6. Segurança</h2>
      <p>Cada conta só enxerga os próprios dados (regras de acesso no banco), a comunicação é criptografada (HTTPS) e as chaves de serviço ficam apenas no servidor. Nenhum sistema é 100% seguro; use uma senha forte e exclusiva.</p>

      <h2>7. Cookies</h2>
      <p>Usamos apenas cookies essenciais para manter você logado. Não usamos cookies de publicidade ou de rastreamento entre sites.</p>

      <h2>8. Crianças e adolescentes</h2>
      <p>O Mymony é destinado a maiores de 18 anos.</p>

      <h2>9. Mudanças e contato</h2>
      <p>Podemos atualizar esta política e avisaremos no app quando a mudança for relevante. Dúvidas ou pedidos sobre seus dados: <ContactLine />.</p>
    </LegalPage>
  );
}
