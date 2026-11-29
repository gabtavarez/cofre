import type { Metadata } from "next";
import { ContactLine, LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Termos de uso · Mymony" };

export default function Termos() {
  return (
    <LegalPage title="Termos de uso" updated="29 de novembro de 2026">
      <p>Ao criar uma conta ou usar o Mymony, você concorda com estes termos. Se não concordar, não use o serviço.</p>

      <h2>1. O que é o Mymony</h2>
      <p>O Mymony é um aplicativo de organização financeira pessoal: você registra receitas, despesas, contas, metas e dívidas e acompanha seus números. O Mymony não movimenta dinheiro, não acessa o seu banco e não é uma instituição financeira.</p>

      <h2>2. Não é consultoria financeira</h2>
      <p>Simuladores, planos, estimativas e textos educativos (como o Plano de dinheiro e o conteúdo de Aprender a investir) são informações gerais calculadas a partir dos dados que você mesmo informa. Não são recomendação de investimento, de crédito ou de qualquer produto, e não garantem resultado. Toda decisão financeira é sua.</p>

      <h2>3. Sua conta</h2>
      <ul>
        <li>Você deve ter 18 anos ou mais, ou ser representado por um responsável legal.</li>
        <li>Mantenha a senha em segredo. Você responde pelo que acontece na sua conta.</li>
        <li>Os dados que você registra são seus. Você é responsável por inseri-los corretamente.</li>
        <li>Ao compartilhar a conta com outra pessoa, ela passa a ver e editar os mesmos dados.</li>
      </ul>

      <h2>4. Uso permitido</h2>
      <p>Não é permitido tentar acessar dados de outras pessoas, burlar o plano Pro ou a segurança do serviço, sobrecarregar a infraestrutura, usar o app para fins ilegais ou compartilhar chaves de Pro de forma indevida. Podemos suspender contas que violem estas regras.</p>

      <h2>5. Plano Pro e pagamentos</h2>
      <ul>
        <li>O uso básico é gratuito. Alguns recursos fazem parte do plano Pro.</li>
        <li>O Pro é vendido como passe avulso (30 dias, 1 ano ou vitalício), <b>sem renovação automática</b>. Os valores aparecem na página Planos antes da compra.</li>
        <li>O pagamento é feito no Mercado Pago, por Pix ou cartão. O Mymony não recebe nem guarda dados do seu cartão.</li>
        <li>O Pro é liberado após a confirmação do pagamento. Comprar de novo soma ao tempo restante.</li>
        <li>Quando um passe com prazo termina, os recursos Pro são bloqueados, mas os seus dados continuam salvos.</li>
        <li>“Vitalício” significa durante a existência do serviço, sem novas cobranças.</li>
        <li><b>Arrependimento:</b> em compras feitas pela internet você pode desistir em até 7 dias após a compra e receber o valor de volta (Código de Defesa do Consumidor, art. 49). Peça pelo contato abaixo.</li>
      </ul>

      <h2>6. Disponibilidade</h2>
      <p>Trabalhamos para manter o serviço estável, mas ele pode ficar indisponível por manutenção ou por falhas de terceiros. Recomendamos exportar seus dados de tempos em tempos (Lançamentos → Exportar). O serviço é oferecido “como está”, sem garantia de funcionamento ininterrupto.</p>

      <h2>7. Limitação de responsabilidade</h2>
      <p>Na extensão permitida em lei, não nos responsabilizamos por decisões tomadas com base nas informações do app, nem por perdas indiretas. Isso não afasta direitos que a lei do consumidor garante a você.</p>

      <h2>8. Encerramento e exclusão</h2>
      <p>Você pode parar de usar o Mymony quando quiser e pedir a exclusão da conta e dos dados pelo contato abaixo.</p>

      <h2>9. Mudanças</h2>
      <p>Podemos atualizar estes termos. Mudanças relevantes serão avisadas no app. Continuar usando depois do aviso significa que você aceitou a nova versão.</p>

      <h2>10. Lei aplicável e contato</h2>
      <p>Estes termos seguem as leis do Brasil. Dúvidas, pedidos de reembolso ou de exclusão de dados: <ContactLine />.</p>
    </LegalPage>
  );
}
