sap.ui.define([
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/custom/Text",
	"com/noveco/pmwb/custom/Input",

], function (Util, Text, Input) {
	"use strict";

	return {

		loadTable: function (param, oTable, context, colorParam = []) {

			const id = param.id ? param.id : param.type,
				tabAlias = param.type,
				parameter = param.parameter || "",
				editable = !!param.editable,
				userTemplate = param.userTemplate || false,
				style = param.styleField || false,
				change = param.change || null,
				totDecimal = param.totDecimal ? param.totDecimal : 0,
				rowPath = param.rowPath ? param.rowPath : "/rows",
				colPath = param.colPath ? param.colPath : "/cols",
				hideEmptyFields = param.hideEmptyFields ? true : false,
				columnOrder = param.columnOrder || false,
				skipColumns = param.skipColumns || false,
				userCode = param.userCode || false,
				feeds = param.feeds,
				freezColumnsName = param.freezColumnsName || false;

			// var dynTableRead = 
			return new Promise(function (resolve, reject) {
				const oModel = Util.oDataModel(); //that.getOwnerComponent().getModel('mainModel');
				oModel.callFunction(
					"/getDynamicTable", {
					method: "GET",
					urlParameters: {
						tableName: tabAlias,
						parameter: parameter
					},
					success: function (oData, response) {
						let dynData, columns;
						try {
							dynData = oData.getDynamicTable.jsonString1.length > 0 ? JSON.parse(oData.getDynamicTable.jsonString1) : [];
							columns = oData.getDynamicTable.jsonString2.length > 0 ? JSON.parse(oData.getDynamicTable.jsonString2) : [];
							// var fldCatalog = oData.getDynamicTable.jsonString4.length > 0 ? JSON.parse(oData.getDynamicTable.jsonString4) : [];
						} catch (f) {
							reject(true);
							return;
						}
						// if (fldCatalog.length > 0) {
						// 	fldCatalog.reduce(function (acc, row) {
						// 	}, []);
						// }

						if (userCode) { dynData = userCode(dynData); }

						if (hideEmptyFields) {
							const uniqFields = dynData.reduce(function (acc, row) {
								return [...new Set(acc.concat(Object.keys(row)))];
							}, []);
							columns = columns.filter(x => uniqFields.find(y => y === x.field || y === x.FIELD));
						}

						if (skipColumns) { columns = columns.filter(x => !skipColumns.find(y => y === x.field || y === x.FIELD)); }
						if (columnOrder) {
							const sortCol = columns.filter(x => columnOrder.find(y => y === x.field || y === x.FIELD));
							// sortCol = columnOrder.reduce(function (acc, row) {
							// 	var col = columns.find(x => x.field === row || x.FIELD === row);
							// 	if (col) { acc.push(col); }
							// 	return acc;
							// }.bind(this), []);

							const notSortCol = columns.filter(col => !sortCol.find(exc => (exc.field && exc.field === col.field) || (exc.FIELD && exc.FIELD === col.FIELD)));
							columns = [...sortCol, ...notSortCol];
						}
						if (style && dynData) {
							dynData.forEach(function (row) {
								if (row[style] && row[style].length !== 0) {
									row[style].forEach((cell) => {
										function base64ToHex(str) {
											const raw = atob(str);
											let result = "";
											for (let i = 0; i < raw.length; i++) {
												const hex = raw.charCodeAt(i).toString(16);
												result += (hex.length === 2 ? hex : "0" + hex);
											}
											return result.toUpperCase();
										}
										if (cell.fieldname) { row["style_" + cell.fieldname.toLowerCase()] = base64ToHex(cell.style); }
										else { row["STYLE_" + cell.FIELDNAME] = base64ToHex(cell.STYLE); }
									});
								}
							});
						}

						if (oTable && !oTable.getBinding("rows")) {
							oTable.bindRows({
								path: rowPath,
								parameters: {
									arrayNames: ["nodes"],
									numberOfExpandedLevels: 1
								}
							});
						}

						if (colorParam.length > 0) {
							dynData = dynData.map(function (row) {
								const colorSet = colorParam.find(x => x.field === row.kpi || x.FIELD === row.kpi);

								if (colorSet) {
									row.negColor = colorSet.negColor;
									row.posColor = colorSet.posColor;
									row.bkgPosColor = colorSet.bkgPosColor;
									row.bkgNegColor = colorSet.bkgNegColor;
								}
								return row;
							});
						}

						context._oModel.setProperty(rowPath, dynData);
						context._oModel.setProperty(colPath, columns);

						if (freezColumnsName) {
							const freezColumn = columns.findIndex(x => freezColumnsName === x.field || freezColumnsName === x.FIELD) + 1;
							if (freezColumn) {
								oTable.setFixedColumnCount(freezColumn);
							}
						}

						if (oTable && !oTable.getBinding("columns")) {
							oTable.bindColumns({
								path: colPath,
								factory: (sId, oContext) => {

									const f = oContext.getObject();
									const colName = f.field || f.FIELD;
									const sColId = colName;
									const sColumnWidth = f.width || f.WIDTH;
									const sLabel = f.label || f.LABEL;
									const sName = colName;
									const fType = f.fieldType || f.FIELD_TYPE;

									const isEditable = !!(editable && sName.indexOf("per") === 0);
									const localTemplate = isEditable ? new Input({
										value: {
											path: sName,
											type: Util.floatType(2)
										},
										inputColorMode: {
											normal: "#f7f7f7",
											edit: "#ffffff",
											fixed: "aliceblue"
										},
										editable: {
											parts: [{
												path: "header>/ctrl/edit"
											}, {
												path: "style_" + sName
											}],
											formatter: function (sEdit, editStyle) {
												// disable '00100000'
												// enable "00080000"
												return sEdit && editStyle === "00080000" ? true : false;
											}
										},
										// liveChange: liveChangeVal,
										change: change,
										textAlign: "End"
									}).attachBrowserEvent("keydown", function (event) {
										//Util.tabNavigation(event);
									}) : new Text({
										text: {
											path: sName,
											type: fType === "I" ? Util.floatType(totDecimal) : new sap.ui.model.type.String(),
										},
										wrapping: false,
										backgroundColor:

										{
											parts: [{
												path: sName
											}, {
												path: "bkgNegColor"
											}, {
												path: "bkgPosColor"
											}],
											formatter: function (sValue, negColor, posColor) {
												// console.log(sValue + " " + negColor + " " + posColor);
												if (!sValue) { return ""; }
												if ((negColor || posColor) && sName !== "kpi") { return +sValue < 0 ? negColor : posColor; }
												return "";
											}
										},

										textColor: {
											parts: [{
												path: sName
											}, {
												path: "negColor"
											}, {
												path: "posColor"
											}],
											formatter: function (sValue, negColor, posColor) {
												if (!sValue) { return ""; }
												if ((negColor || posColor) && sName !== "kpi") { return +sValue < 0 ? negColor : posColor; }
												return "";
											}
										},
										rowHeight: "26px",
										textAlign: fType === "I" ? "End" : "Begin",

									});
									return new sap.ui.table.Column(id + sColId, {
										visible: true,
										grouped: false,
										sorted: false,
										sortProperty: false,
										filterProperty: false,
										showFilterMenuEntry: false,
										showSortMenuEntry: false,
										width: sColumnWidth,
										autoResizable: true,
										label: new sap.m.Label({
											text: sLabel
										}),
										template: userTemplate ? userTemplate(sName, fType) : localTemplate,
										// .addStyleClass(editable ? 'novTxtLeftMargin' : ''),
										hAlign: fType === "I" ? "End" : "Begin"
									});
								}
							});
						}

						Util.setBusyTabPanel(false);

						const retData = param.no_chart ? {
							tableRows: dynData,
							tableCols: columns
						} : this.makeChartData(dynData, columns, feeds);
						resolve(retData);

					}.bind(this),
					error: function (oError) {
						Util.setBusyTabPanel(false);
						reject(true);
					}
				});

			}.bind(this));

		},

		makeChartData: function (dynData, columns, allFeeds) {
			const feedList = [];
			const measuresList = [];

			if (allFeeds) {
				allFeeds.forEach(x => measuresList.push({
					name: x,
					value: "{ path: '" + x + "', formater: '.formatFloat'}"
				}));
			}
			const chart_data = dynData.reduce((acc, row) => {
				feedList.push(row.kpi);
				if (!allFeeds) {
					measuresList.push({
						name: row.kpi,
						value: "{ path: '" + row.kpi + "', formater: '.formatFloat'}"
					});
				}
				Object.keys(row).forEach(function (v) {
					if ((v.indexOf("per") === 0 && v.indexOf("per00000") !== 0) || v.indexOf("PER") === 0 && v.indexOf("PER00000") !== 0) {
						if (columns.find(x => x.field === v || x.FIELD === v)) {
							acc.push({
								[row.kpi]: row[v],
								period: columns.find(x => x.field === v || x.FIELD === v).label,
								fieldName: v,
							});
						}
					}
				});
				return acc;
			}, [])
				.sort(function compare(a, b) {
					if (a.fieldName < b.fieldName) {
						return -1;
					}
					if (a.fieldName > b.fieldName) {
						return 1;
					}
					return 0;
				});

			return {
				chart_data: chart_data,
				feedList: feedList,
				measuresList: measuresList,
				tableRows: dynData,
				tableCols: columns
			};

		},

	};
});