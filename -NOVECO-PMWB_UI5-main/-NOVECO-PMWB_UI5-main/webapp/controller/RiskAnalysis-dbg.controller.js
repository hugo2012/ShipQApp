sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/Charts",
	"com/noveco/pmwb/utils/chartExpendButton",
	"../utils/persoUtils",
	"../utils/constParam"

], function (Controller, Util, Charts, chartFullScreen, persoUtils, constParam) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.RiskAnalysis", {

		onInit: function () {
			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().subscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().subscribe("resources", "init", this.resInit, this);
			const oView = this.getView();
			const oDataModel = this.getOwnerComponent().getModel("mainModel");
			oDataModel.getMetaModel().loaded().then(() => {
				oView.setModel(oDataModel.getMetaModel(), "meta");
			});
			this._oModel = new sap.ui.model.json.JSONModel();

			this.getView().setModel(this._oModel);

			this._uiModel = this.getOwnerComponent().getModel("headerModel");
			this.getView().setModel(this._uiModel, "header");
			this._oMeta = [];
		},

		resInit: function () {
			Charts.draw20(this._oModel, "bar", this.getView().byId("id10"));
			Charts.draw21_portal_periodview(this._oModel, "dual_column", this.getView().byId("id20"), true);
			chartFullScreen.initExpandButton("idRiskChartPanel1", "htmlControl1", "idRiskChartContainer1", this);
			chartFullScreen.initExpandButton("idRiskChartPanel2", "htmlControl2", "idRiskChartContainer2", this);
		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().unsubscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().unsubscribe("resources", "init", this.resInit, this);
		},

		onReset: function () {
			const skipList = ["col", "col_sce", "col_kpi"];
			Util.resetModel(this._oModel, skipList);
		},

		layoutInit: function () {

			this._oModel.setProperty("/profiles", Util.getTableVariants("RSKL"));

			this.setupTable("idRiskTable", "RSKL", "NOVECO.UI5_PMWB_SRV.Risk", "col", "/rows");
			this.setupTable("idScenarioTable", "RSCE", "NOVECO.UI5_PMWB_SRV.RiskScenario", "col_sce", "/rows_sce", false);
			this.setupTable("idScenarioKpiTable", "RKPI", "NOVECO.UI5_PMWB_SRV.RiskKPI", "col_kpi", "/rows_kpi", false);

			Util.defaultProfile("idVarianTreeTable", Util.getTableColumns("RSKL")[0].Variant, this);
		},

		onTreeRowSelected: function (c, e, d) {

			// Need to fix multiple requests
			if (!d || !Util.navigationCheck("TAB_RISKS")) {
				return;
			}
			this.fetchData();
		},

		onIconTabBarSelect: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_RISKS")) {
				return;
			}
			Util.setGlobalVar("T1-ACTIVETAB", "TAB_RISKS", this.getOwnerComponent().getModel("mainModel"));
			this.fetchData();
		},

		fetchData: function () {
			Promise.all([
				this.fillTable("/RiskSet", "rows"),
				this.fillTable("/RiskScenarioSet", "rows_sce"),
				this.fillTable("/RiskKPISet", "rows_kpi", function () {
					this._oModel.setProperty("/pressed", Util.revenueFound());
					this.setGraphs();
					this._oModel.setProperty("/rows", this.buildTree("RiskType", this._oModel.oData.rows, this._oModel.oData.col));
					this.hideFields();
					Util.setBusyTabPanel(false);
				}.bind(this))
			])
				.then(actionList => {
					actionList.forEach(action => {
						if (action) {
							action();
						}
					});
				});
		},

		buildTree: function (groupBy, oData, Columns) {

			const aData = oData.slice();
			const aColumns = Columns.slice();

			// Group by name
			const groupedDataSums = {};

			const groupedData = aData.reduce(function (r, a) {
				const ref = a[groupBy];
				r[ref] = r[ref] || [];
				a.colorId = a.RiskType;
				delete a[groupBy];
				r[ref].push(a);
				return r;
			}, Object.create(null));

			let aSum = {};
			const aTotSum = {};
			const aGroupKeys = Object.keys(groupedData);
			const outData = {
				nodes: []
			};

			// Calculate Summs
			aGroupKeys.forEach(function (val) {
				aColumns.forEach(function (row) {
					if (row.DoSum === "X") {

						aSum[row.ColumnName] = groupedData[val].reduce(function (sum, a) {
							if (a[row.ColumnName].length === 0) { return sum; }
							return sum + +a[row.ColumnName];
						}, 0);

						if (isNaN(aTotSum[row.ColumnName])) {
							aTotSum[row.ColumnName] = 0;
							aTotSum[row.ColumnName] += +aSum[row.ColumnName];
						} else {
							aTotSum[row.ColumnName] += +aSum[row.ColumnName];
						}
					}
					aSum[groupBy] = val;
				});
				groupedDataSums[val] = aSum;
				aSum = {};
			});

			// Create output data
			aGroupKeys.forEach(function (val) {
				groupedDataSums[val].nodes = groupedData[val];
				outData.nodes.push(groupedDataSums[val]);
			});
			aTotSum[groupBy] = "*";
			outData.nodes.push(aTotSum);
			return outData;
		},

		fillTable: function (sDataSetName, sRowsBinding, callFunction) {
			const oModel = this.getOwnerComponent().getModel("mainModel");
			return new Promise(
				function (resolve, reject) {
					oModel.read(sDataSetName, {
						success: (oData) => {
							this._oModel.setProperty("/" + sRowsBinding, oData.results);
							resolve(callFunction);
						},
						error: function () { }
					});
				}.bind(this));
		},

		setGraphs: function () {

			// profit_perct
			const dataKpi = this._oModel.oData.rows_kpi;
			const c20 = dataKpi.reduce((acc, row) => {
				const kpi = {
					Name: row.Scenario,
					Value: this._oModel.oData.pressed ? row.ProfitPerct : row.BudgDeficitPerc
				};
				if (+kpi.Value !== 0) {
					acc.push(kpi);
				}
				return acc;
			}, []);
			this._oModel.setProperty("/c20", c20);

			// update color dataPointStyle
			let palColor = ["#7EA8DE", "#C6DE7F", "#FFE570", "#C4B3EC", "#A9CCC5", "#C7AC89", "#DC8ABC"];
			let rules = dataKpi.map((row, index) => {
				return {
					dataContext: {
						Name: row.Scenario
					},
					properties: {
						color: palColor[index],
					},
					displayName: row.Scenario
				};
			});

			let dataPointStyle = {
				rules: rules
			};
			let oProperty = {
				plotArea: {
					dataPointStyle: dataPointStyle,
					dataLabel: {
						renderer: function (e) {
							e.text = e.text + "%";
						}
					}
				},
				legend: {
					visible: false
				},
			};

			this.getView().byId("id10").vizUpdate({
				properties: oProperty
			});

			Charts.autoMin(this.getView().byId("id10"));

			const c21 = dataKpi.map(row => ({
				Category: row.Scenario,
				Eac: row.Eac,
				CurrentBudget: row.CurrentBudget,
				BudgetDef: row.BudgetDeficit,
				RevenuePlan: row.RevenuePlan,
				ProfitValue: row.ProfitValue
			}));

			this._oModel.setProperty("/c21", c21);

			// update color dataPointStyle
			palColor = ["#7EA8DE", "#C6DE7F", "#FFE570", "#C4B3EC", "#A9CCC5", "#C7AC89", "#DC8ABC"];
			const palColor_S = ["#ff7f80", "#ffd968", "#7ecc93"]; // [error warning good]

			rules = !this._oModel.oData.pressed ? [{
				dataContext: {
					"Estim.At Compl.": "*"
				},
				properties: {
					color: palColor[1]
				},
				displayName: "Estim.At Compl."
			}, {
				dataContext: {
					"Current Budget": "*"
				},
				properties: {
					color: palColor[0]
				},
				displayName: "Current Budget"
			}, {
				callback: function (data, ExtData) {
					return !!(data.measureNames === "Budg.Def(+/-)" && data[data.measureNames] >= 0);
				},
				properties: {
					color: palColor_S[2]
				},
				displayName: "Budg.Def(+)"
			}, {
				callback: function (data, ExtData) {
					return !!(data.measureNames === "Budg.Def(+/-)" && data[data.measureNames] < 0);
				},
				properties: {
					color: palColor_S[0]
				},
				displayName: "Budg.Def(-)"
			}] : [{
				dataContext: {
					"Estim.At Compl.": "*"
				},
				properties: {
					color: palColor[1]
				},
				displayName: "Estim.At Compl."
			}, {
				dataContext: {
					"Plan Revenue": "*"
				},
				properties: {
					color: palColor[6]
				},
				displayName: "Plan Revenue"
			}, {
				callback: function (data, ExtData) {
					return !!(data.measureNames === "Profit(+/-)" && data[data.measureNames] >= 0);
				},
				properties: {
					color: palColor_S[2]
				},
				displayName: "Profit(+)"
			}, {
				callback: function (data, ExtData) {
					return !!(data.measureNames === "Profit(+/-)" && data[data.measureNames] < 0);
				},
				properties: {
					color: palColor_S[0]
				},
				displayName: "Profit(-)"
			}];

			dataPointStyle = {
				rules: rules
			};
			oProperty = {
				plotArea: {
					dataPointStyle: dataPointStyle,
				},
				legend: {
					visible: true
				},
			};

			const feeds1 = !this._oModel.oData.pressed ? ["Current Budget", "Estim.At Compl."] : ["Estim.At Compl.", "Plan Revenue"];
			const feeds2 = !this._oModel.oData.pressed ? ["Budg.Def(+/-)"] : ["Profit(+/-)"];

			const feedValue1 = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": feeds1
			}),
				feedValue2 = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "valueAxis2",
					"type": "Measure",
					"values": feeds2
				}),
				feedCategory1 = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Category"]
				});

			const oFeeds1 = [feedValue1, feedValue2, feedCategory1];

			const oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Category",
					value: "{Category}"
				}],
				measures: [{
					name: "Current Budget",
					value: "{ path: 'CurrentBudget', formater: '.formatFloat'}"
				}, {
					name: "Estim.At Compl.",
					value: "{ path: 'Eac', formater: '.formatFloat'}"
				}, {
					name: "Plan Revenue",
					value: "{ path: 'RevenuePlan', formater: '.formatFloat'}"
				}, {
					name: "Budg.Def(+/-)",
					value: "{ path: 'BudgetDef', formater: '.formatFloat'}"
				}, {
					name: "Profit(+/-)",
					value: "{ path: 'ProfitValue', formater: '.formatFloat'}"
				},],
				data: {
					path: "/c21"
				}
			});
			this.getView().byId("id20").destroyFeeds();
			this.getView().byId("id20").vizUpdate({
				feeds: oFeeds1,
				data: oDataset,
				properties: oProperty
			});

			Charts.autoMin(this.getView().byId("id20"));

		},

		setupTable: function (idTable, sHandle, sMetaTable, sColumnDataPath, sRowsPath, bSave = true) {
			const oTable = this.byId(idTable);
			oTable.bindRows({
				path: sRowsPath,
				parameters: {
					arrayNames: ["nodes"]
				}
			});
			this.setTableColumns(Util.getTableColumns(sHandle), idTable, sMetaTable, sColumnDataPath, oTable, bSave);
		},

		onOpenPopover: function (oEvent) {
			Util.onOpenPopover(oEvent, this);
		},

		onSelectProfile: function (profile) {

			const sTabVariant = profile;

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/getProfile", {
				method: "GET",
				urlParameters: {
					report: "/NOVECO/EPM_WORKBENCH",
					handle: "RSKL",
					variant: sTabVariant
				},
				success: function (oData, response) {
					this.refreshColumns(oData);
				}.bind(this),
				error: function (oError) { }
			});
		},

		setTableColumns: function (oData, sTableId, sMetaTable, sColumnDataPath, oTable, bSaveLayout) {

			const param = {
				oData: oData,
				oModel: this._oModel,
				tableId: sTableId,
				metaTable: sMetaTable,
				columnDataPath: sColumnDataPath,
				oTable: oTable,
				bSave: bSaveLayout
			};

			Util.setTableColumns(param, this.columnFactory.bind(this), this);
		},

		refreshColumns: function (oData, idTable, sMetaTable, sColumnDataPath) {

			const sTabVariant = oData.length > 0 ? oData[0].Variant.replace(/\W/g, "") : "";
			const oTable = this.byId(idTable);

			const oEntity = this.mainModel().getMetaModel().getODataEntityType(sMetaTable);
			this._oModel.oData[sColumnDataPath] = oData;

			if (oData.length === 0) {
				oEntity.property.forEach(meta => {
					const colList = {};
					colList.ColumnName = meta.name;
					colList.Visible = false;
					this._oModel.oData[sColumnDataPath].push(colList);
				});
			}
			if (!oTable.getBinding("columns")) {
				oTable.bindColumns({
					path: "/" + sColumnDataPath,
					factory: function (sId, oContext) {

						const colName = oContext.getObject().ColumnName;
						const colHide = oContext.getObject().Visible;
						const oMetadata = oEntity ? oEntity.property.find(x => x.name === colName) : null;
						if (idTable === "idRiskTable") {
							this._oMeta.push({
								colName: colName,
								colHide: colHide
							});
						}

						return this.columnFactory(colName, colHide, oMetadata, idTable + oMetadata.name);

					}.bind(this)
				});
			}

			const urlParameters = {
				Command: "GET",
				Control_id: idTable + sTabVariant,
				Value: "",
			};

			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.callFunction(
				"/appperso", {
				method: "GET",
				urlParameters,
				success: function (persoData, response) {
					const PersoData = persoData.results[0] ? oData.results[0].PersoString : "";
					if (this["_oTPC" + idTable]) { this["_oTPC" + idTable].destroy(); }

					this["_oTPC" + idTable] = new sap.ui.table.TablePersoController({
						table: oTable,
						persoService: persoUtils.PersoService(idTable + sTabVariant, this.getOwnerComponent().getModel("mainModel"), PersoData)
					});
					this._oModel.refresh(false); // fix after variant applied
				}.bind(this),
				error: function (oError) { }
			});

			oTable.addCustomData(new sap.ui.core.CustomData({ // PersoService: customDataKey
				key: "persoKey",
				value: "PersoTable"
			}));
		},

		onToggle: function (oEvent) {
			if (oEvent.getParameter("pressed") || (!this.byId("idBudgetBtn").getPressed() && !this.byId("idProfitBtn").getPressed())) {
				const btnPress = oEvent.getParameter("id").indexOf("idBudgetBtn") < 0;
				this._oModel.setProperty("/pressed", btnPress);
				this.setGraphs();
			}
			this.hideFields();
		},

		hideFields: function () {

			const riskKpiFields = ["RevenuePlan", "ProfitValue", "ProfitPerct", "CurrentBudget", "BudgetDeficit", "BudgDeficitPerc"];
			const riskFields = ["EstimatedRev", "ExpectedReven", "RevExpectedPerct", "Profit"];
			const riskSceFields = ["RiskRevenue", "Impact", "ExpectedReven", "RevenIncRisk",
				"ProfitValIncRisk", "ProfitPrctIncRisk", "BudgetIncRisk", "BudDefValIncRisk",
				"BudDefPrctIncRisk", "ExpectedBudget"
			];

			riskFields.forEach((row) => {
				const fields = this.byId("idRiskTable").getColumns();
				const field = fields.find(element => element.getId().includes(row));
				if (field) {
					field.setVisible(this._oModel.oData.pressed);
				}
			});

			riskKpiFields.forEach(function (row, index) {
				this.byId("idScenarioKpiTable").getColumns().find(function (element) {
					return element.getId().indexOf(row) >= 0;
				}).setVisible(index < 3 ? this._oModel.oData.pressed : !this._oModel.oData.pressed);
			}.bind(this));

			riskSceFields.forEach(function (row, index) {
				this.byId("idScenarioTable").getColumns().find(function (element) {
					return element.getId().indexOf(row) >= 0;
				}).setVisible(index < 6 ? this._oModel.oData.pressed : !this._oModel.oData.pressed);
			}.bind(this));

		},

		onPersoButtonPressed: function (oEvent) {
			const idTable = "idRiskTable";
			this["_oTPC" + idTable].openDialog(persoUtils.get_oTPC_dialog_params());
		},

		onPersoRestore: function () {

			const id = "idRiskTable";
			const perso = this["_oTPC" + id];
			const param = constParam.persoHandle.call(this, id);
			perso.getPersoService().delPersData();
			perso.getPersoService().selectProfile(this._oModel.oData[param.colPath].find(x => x.TableName === param.handle).Variant, param, this);

		},

		columnFactory: function (sId, sHide, oContext, sColId) {

			const sName = oContext.name;
			const sType = oContext.type;
			const sLabel = oContext["sap:label"];
			const bVisible = oContext["sap:visible"] !== "false" && !sHide;
			const iLen = oContext.maxLength ? parseInt(oContext.maxLength, 10) : 10;
			let sColumnWidth;

			switch (sType) {
				case "Edm.String":
					if (sName === "Description") { sColumnWidth = "20rem"; }
					else if (iLen >= 15) {
						sColumnWidth = "11rem";
					} else if (iLen >= 7) {
						sColumnWidth = "9rem";
					} else if (iLen >= 6) {
						sColumnWidth = "5rem";
					} else {
						sColumnWidth = "3rem";
					}
					break;
				case "Edm.Boolean":
					sColumnWidth = "3em";
					break;
				default:
					sColumnWidth = "7em";
					break;
			}

			const custData = new sap.ui.core.CustomData({
				key: "text-color",
				writeToDom: true,
				value: {
					path: "colorId",
					formatter: function (v) {
						if (v === "Threat") { return "red"; }
						if (v === "Opportunity") { return "green"; }
						return "normal";
					}
				}
			});

			const textFld = new sap.m.Text({
				text: {
					path: sName,
					type: sType.indexOf("Decimal") >= 0 ? Util.floatType() : new sap.ui.model.type.String(),
					formatter: function (v) {
						return +v === 0 ? null : v; // hide 0 values
					}

				},
				wrapping: false,
				customData: sColId.indexOf("idRiskTable") >= 0 ? custData : null
			});

			const triggerHyperLink = (oEvent, colName) => {

				const rowId = oEvent.getSource().getParent().getIndex();
				const oTableContext = this.byId("idRiskTable").getContextByIndex(rowId);
				const cellValue = colName === "Qmnum" ? oEvent.getSource().getText() : oTableContext.getProperty("Qmnum");

				const UrlParam = [Util.getProjectId(), cellValue, "variations"].toString();
				const sControl = "evm_call";

				const UrlString = Util.getHostUrl() + UrlParam + ";L_CTRL-LOW=" + sControl;
				sap.m.URLHelper.redirect(UrlString, true);

			};

			const lnkDrilDown = new sap.m.Link({
				text: {
					path: sName,
					type: new sap.ui.model.type.String(),
				},
				customData: new sap.ui.core.CustomData({
					key: "text-color",
					writeToDom: true,
					value: {
						path: "colorId",
						formatter: function (v) {
							if (v === "Threat") { return "red"; }
							if (v === "Opportunity") { return "green"; }
							return "normal";
						}
					}
				}),
				press: function (oEvent) {
					triggerHyperLink(oEvent, sName);
				}
			}).addStyleClass("hyperLinkRiskColor");

			const isHyperlink = ["Qmnum", "Qmtxt"].includes(sName);


			return new sap.ui.table.Column(sColId, {
				visible: bVisible,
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

				template: isHyperlink ? lnkDrilDown : textFld,

				hAlign: sType && sType.indexOf("Decimal") >= 0 ? "End" : "Begin"
			});

		}

	});

});