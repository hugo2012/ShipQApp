/*eslint-disable no-console, no-alert */

sap.ui.define([
	"sap/m/MessageToast",
	'sap/ui/export/Spreadsheet'
], function (MessageBox, MessageToast, Spreadsheet) {
	"use strict";

	return {

		exportTable: function (oTable, projId) {
			if (!oTable) return;

			var colBinding = ["ColumnName","field"];

			var aCols, aRows, oSettings, oSheet;
			var rowsPath = oTable.getBinding().getPath();

			var createColumnConfig = function (columns) {
				return columns.reduce(function (acc, col) {

					if (col.getVisible()) {

						var fldName = col.getBindingContext().getObject()[colBinding[0]] || col.getBindingContext().getObject()[colBinding[1]]; 
						var template = col.getAggregation("template").getBindingInfo('text');
						
						if (template && template.parts) {
							template = template.parts[0];
						}
						
						var sType = template && template.type && template.type.sName === "Float" ? 'number' : 'string';

						acc.push({
							label: col.getLabel().getProperty('text'),
							property: fldName,
							type: sType,
							scale: 0
						});
					}
					return acc;
				}.bind(this),[]);
			};

			aCols = createColumnConfig(oTable.getColumns());

			var flattenTree = function (node) {
				
				return node.reduce(function (acc, row) {
					acc.push(row);
					if (row.nodes)
						acc = acc.concat(flattenTree(row.nodes));
					return acc;
				}, []);
			}.bind(this);

			if (oTable.isTreeBinding()) {
				var data = oTable.getBinding().getModel().getData()[rowsPath.slice(1)];
				if (Array.isArray(data)) aRows = flattenTree(oTable.getBinding().getModel().getData()[rowsPath.slice(1)]);
				else aRows = flattenTree(oTable.getBinding().getModel().getData()[rowsPath.slice(1)].nodes);
			}
			else
				aRows = oTable.getBinding().getModel().getData()[rowsPath.slice(1)];

			// debugger;

			oSettings = {
				workbook: {
					columns: aCols
				},
				fileName: projId + ".xlsx",
				dataSource: aRows
			};

			oSheet = new sap.ui.export.Spreadsheet(oSettings);
			oSheet.build()
				.then(function () {})
				.finally(oSheet.destroy());
		},

	};

});