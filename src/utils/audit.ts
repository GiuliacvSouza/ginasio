type ValorAuditoria = string | number | boolean | null;

export function registarAuditoria(
  evento: string,
  dados: Record<string, ValorAuditoria>
): void {
  console.log(
    JSON.stringify({
      tipo: "auditoria",
      evento,
      em: new Date().toISOString(),
      ...dados
    })
  );
}
