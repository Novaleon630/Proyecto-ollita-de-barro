import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { ReportesService } from './reportes.service';

// Tipo del objeto que devuelve ReportesService.resumen(), sin tener que repetirlo a mano.
type Resumen = Awaited<ReturnType<ReportesService['resumen']>>;

// Colores de la marca (los mismos que usa el frontend).
const BARRO = '#9a4425';
const MADERA = '#4a2f20';
const CREMA = '#f8eddd';
const GRIS = '#9a8f85';

const ESTADOS: Record<string, string> = {
    pendiente_pago: 'Esperando pago',
    pago_reportado: 'Pago por confirmar',
    pagado: 'Pagado',
    en_preparacion: 'En preparación',
    listo: 'Listo',
    entregado: 'Entregado',
    cancelado: 'Cancelado',
};

const CATEGORIAS: Record<string, string> = {
    almuerzo: 'Almuerzos',
    especial: 'Especiales',
};

const bs = (n: number) => `Bs ${n.toFixed(2)}`;
// "2026-12-02" -> "02/12/2026"
const fechaCorta = (iso: string) =>
    `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

// Margen y ancho útil de la hoja (A4 = 595 x 842 puntos).
const MARGEN = 50;
const ANCHO = 595 - MARGEN * 2;

@Injectable()
export class ReportesPdfService {
    constructor(private readonly reportesService: ReportesService) { }

    // Arma el PDF en memoria y lo devuelve como Buffer para enviarlo en la respuesta.
    async generar(dias: number): Promise<Buffer> {
        const datos = await this.reportesService.resumen(dias);
        const doc = new PDFDocument({ size: 'A4', margin: MARGEN });

        // pdfkit va "emitiendo" el PDF por partes; las juntamos en un solo Buffer.
        const partes: Buffer[] = [];
        doc.on('data', (parte: Buffer) => partes.push(parte));
        const terminado = new Promise<Buffer>((resolve) =>
            doc.on('end', () => resolve(Buffer.concat(partes))),
        );

        this.encabezado(doc, datos);
        this.tarjetasResumen(doc, datos);
        this.graficoVentasPorDia(doc, datos);
        this.tablaVentasPorDia(doc, datos);
        this.tablaSimple(
            doc,
            'Platos más vendidos',
            ['Plato', 'Unidades'],
            datos.platosTop.map((p) => [p.nombre, String(p.unidades)]),
        );
        const totalCategorias = datos.ventasPorCategoria.reduce(
            (s, c) => s + c.total,
            0,
        );
        this.tablaSimple(
            doc,
            'Ventas por categoría',
            ['Categoría', 'Total', '%'],
            datos.ventasPorCategoria.map((c) => [
                CATEGORIAS[c.categoria] ?? c.categoria,
                bs(c.total),
                totalCategorias
                    ? `${((c.total / totalCategorias) * 100).toFixed(1)}%`
                    : '0%',
            ]),
        );
        this.tablaSimple(
            doc,
            'Pedidos del período por estado',
            ['Estado', 'Cantidad'],
            datos.pedidosPorEstado.map((e) => [
                ESTADOS[e.estado] ?? e.estado,
                String(e.cantidad),
            ]),
        );

        doc.end();
        return terminado;
    }

    private encabezado(doc: PDFKit.PDFDocument, datos: Resumen) {
        const desde = datos.ventasPorDia[0]?.fecha;
        const hasta = datos.ventasPorDia[datos.ventasPorDia.length - 1]?.fecha;
        const generado = new Date().toLocaleString('es-BO', {
            timeZone: 'America/La_Paz',
        });

        doc
            .fillColor(BARRO)
            .font('Helvetica-Bold')
            .fontSize(22)
            .text('Ollita de Barro');
        doc.fillColor(MADERA).fontSize(16).text('Reporte de ganancias');
        doc.font('Helvetica').fontSize(10).fillColor(GRIS);
        if (desde && hasta) {
            doc.text(
                `Período: ${fechaCorta(desde)} al ${fechaCorta(hasta)} (${datos.dias} días)`,
            );
        }
        doc.text(`Generado: ${generado} (hora de Bolivia)`);
        doc.text(
            'Incluye pedidos en línea pagados, contados por su día de recojo.',
        );
        doc.moveDown();
    }

    // Cuatro recuadros con los mismos números que las tarjetas de la pantalla.
    private tarjetasResumen(doc: PDFKit.PDFDocument, datos: Resumen) {
        const variacion =
            datos.variacion === null
                ? 'Sin datos'
                : `${datos.variacion >= 0 ? '+' : ''}${datos.variacion}%`;
        const tarjetas: [string, string][] = [
            ['Ventas del período', bs(datos.totalVentas)],
            ['Pedidos pagados', String(datos.pedidosPagados)],
            ['Ticket promedio', bs(datos.ticketPromedio)],
            ['Vs. período anterior', variacion],
        ];

        const y = doc.y;
        const ancho = (ANCHO - 30) / 4;
        tarjetas.forEach(([titulo, valor], i) => {
            const x = MARGEN + i * (ancho + 10);
            doc.roundedRect(x, y, ancho, 55, 6).fill(CREMA);
            doc
                .fillColor(MADERA)
                .font('Helvetica')
                .fontSize(9)
                .text(titulo, x + 8, y + 8, { width: ancho - 16 });
            doc
                .fillColor(BARRO)
                .font('Helvetica-Bold')
                .fontSize(14)
                .text(valor, x + 8, y + 28, { width: ancho - 16 });
        });
        doc
            .fillColor(GRIS)
            .font('Helvetica')
            .fontSize(9)
            .text(`Período anterior: ${bs(datos.totalAnterior)}`, MARGEN, y + 62);
        doc.x = MARGEN;
        doc.moveDown(1.5);
    }

    // Gráfico de barras dibujado con rectángulos, igual que "Ventas por día" en la pantalla.
    private graficoVentasPorDia(doc: PDFKit.PDFDocument, datos: Resumen) {
        this.titulo(doc, 'Ventas por día');
        const alto = 140;
        const top = doc.y;
        const base = top + alto;
        const mayorVenta = Math.max(0, ...datos.ventasPorDia.map((d) => d.total));
        // Evitamos dividir entre 0 cuando no hubo ventas en el periodo.
        const maximo = mayorVenta || 1;
        const paso = ANCHO / datos.ventasPorDia.length;
        const anchoBarra = Math.max(paso * 0.7, 1);

        doc
            .moveTo(MARGEN, base)
            .lineTo(MARGEN + ANCHO, base)
            .strokeColor(GRIS)
            .lineWidth(0.5)
            .stroke();
        datos.ventasPorDia.forEach((d, i) => {
            const h = (d.total / maximo) * (alto - 15);
            const x = MARGEN + i * paso + (paso - anchoBarra) / 2;
            if (h > 0) doc.rect(x, base - h, anchoBarra, h).fill(BARRO);
        });

        // Etiquetas: el máximo arriba a la izquierda y las fechas de inicio y fin abajo.
        doc.fillColor(GRIS).font('Helvetica').fontSize(8);
        doc.text(`Máx: ${bs(mayorVenta)}`, MARGEN, top);
        const primera = datos.ventasPorDia[0]?.fecha;
        const ultima = datos.ventasPorDia[datos.ventasPorDia.length - 1]?.fecha;
        if (primera && ultima) {
            doc.text(fechaCorta(primera), MARGEN, base + 4);
            doc.text(fechaCorta(ultima), MARGEN, base + 4, {
                width: ANCHO,
                align: 'right',
            });
        }
        doc.x = MARGEN;
        doc.y = base + 20;
        doc.moveDown();
    }

    private tablaVentasPorDia(doc: PDFKit.PDFDocument, datos: Resumen) {
        const filas = datos.ventasPorDia.map((d) => [
            fechaCorta(d.fecha),
            bs(d.total),
        ]);
        filas.push(['TOTAL', bs(datos.totalVentas)]);
        this.tablaSimple(
            doc,
            'Detalle de ventas por día',
            ['Fecha', 'Total'],
            filas,
            true,
        );
    }

    // Tabla genérica: la primera columna a la izquierda y las demás alineadas a la derecha.
    private tablaSimple(
        doc: PDFKit.PDFDocument,
        titulo: string,
        columnas: string[],
        filas: string[][],
        ultimaFilaEnNegrita = false,
    ) {
        this.titulo(doc, titulo);
        if (filas.length === 0) {
            doc
                .fillColor(GRIS)
                .font('Helvetica')
                .fontSize(10)
                .text('Sin datos en este período.');
            doc.moveDown();
            return;
        }

        const altoFila = 18;
        const anchoPrimera = ANCHO * 0.55;
        const anchoResto = (ANCHO - anchoPrimera) / (columnas.length - 1);
        const dibujarFila = (
            celdas: string[],
            negrita: boolean,
            fondo?: string,
        ) => {
            // Si la fila no cabe en la hoja, pasamos a una nueva página.
            if (doc.y + altoFila > doc.page.height - MARGEN) doc.addPage();
            const y = doc.y;
            if (fondo) doc.rect(MARGEN, y, ANCHO, altoFila).fill(fondo);
            doc
                .fillColor(MADERA)
                .font(negrita ? 'Helvetica-Bold' : 'Helvetica')
                .fontSize(10);
            celdas.forEach((texto, i) => {
                const x =
                    i === 0 ? MARGEN + 6 : MARGEN + anchoPrimera + (i - 1) * anchoResto;
                const ancho = i === 0 ? anchoPrimera - 12 : anchoResto - 6;
                doc.text(texto, x, y + 5, {
                    width: ancho,
                    align: i === 0 ? 'left' : 'right',
                    lineBreak: false,
                });
            });
            doc.y = y + altoFila;
        };

        dibujarFila(columnas, true, CREMA);
        filas.forEach((fila, i) => {
            const esUltima = i === filas.length - 1;
            dibujarFila(
                fila,
                ultimaFilaEnNegrita && esUltima,
                ultimaFilaEnNegrita && esUltima ? CREMA : undefined,
            );
        });
        doc.x = MARGEN;
        doc.moveDown();
    }

    private titulo(doc: PDFKit.PDFDocument, texto: string) {
        // Evita que un título quede solo al final de la hoja.
        if (doc.y > doc.page.height - MARGEN - 80) doc.addPage();
        doc.x = MARGEN;
        doc.fillColor(MADERA).font('Helvetica-Bold').fontSize(13).text(texto);
        doc.moveDown(0.4);
    }
}