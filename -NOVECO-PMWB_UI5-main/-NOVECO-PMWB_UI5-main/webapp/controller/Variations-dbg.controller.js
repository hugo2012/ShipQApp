sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/Charts",
	"com/noveco/pmwb/utils/chartExpendButton",
	"com/noveco/pmwb/utils/jsonDynTable",
	"../utils/persoUtils",
	"../utils/constParam"

], function (Controller, Util, Charts, chartFullScreen, dynTable, persoUtils, constParam) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.Variations", {

		onInit: function () {

			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().subscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().subscribe("resources", "init", this.resInit, this);
			sap.ui.getCore().getEventBus().subscribe("ProjectReset", "Open", this.onIconTabBarSelect, this);

			this._oModel = new sap.ui.model.json.JSONModel();
			this.getView().setModel(this._oModel);

			this._uiModel = this.getOwnerComponent().getModel("headerModel");
			this.getView().setModel(this._uiModel, "header");

			this.byId("idVariationsTable").setModel(this._oModel);
			this.byId("idVariationsTable").bindRows({
				path: "/rows_var"
			});

		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().unsubscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().unsubscribe("resources", "init", this.resInit, this);
			sap.ui.getCore().getEventBus().unsubscribe("ProjectReset", "Open", this.onIconTabBarSelect, this);
		},

		resInit: function () {
			Charts.draw20(this._oModel, "bar", this.getView().byId("id10"));
			Charts.draw21_portal_periodview(this._oModel, "column", this.getView().byId("id20"));

			Charts.draw22Pie(this._oModel, "pie", this.getView().byId("id11"));
			Charts.draw22Pie(this._oModel, "pie", this.getView().byId("id12"));

			chartFullScreen.initExpandButton("idVarChartPanel10", "htmlControl10", "idVarChartContainer10", this);
			chartFullScreen.initExpandButton("idVarChartPanel11", "htmlControl11", "idVarChartContainer11", this);
			chartFullScreen.initExpandButton("idVarChartPanel12", "htmlControl12", "idVarChartContainer12", this);
			chartFullScreen.initExpandButton("idVarChartPanel20", "htmlControl20", "idVarChartContainer20", this);
		},

		onReset: function () {
			const skipList = [];
			Util.resetModel(this._oModel, skipList);
		},

		layoutInit: function () {
			const oColumns = Util.getTableColumns("VARI");
			const sTableId = "idVariationsTable";
			const sColPath = "columns";
			const sMetaData = "NOVECO.UI5_PMWB_SRV.Variations";

			this._oModel.setProperty("/profiles", Util.getTableVariants("VARI"));
			this.setTableColumns(oColumns, sTableId, sMetaData, sColPath, this.byId(sTableId));
			Util.setFreezColumn(this.byId("idVariationsTable"), oColumns);

			this.byId("idVarianTreeTable").addCustomData(new sap.ui.core.CustomData({
				key: "profile",
				value: oColumns[0].Variant
			}));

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

		onOpenPopover: function (oEvent) {
			persoUtils.onOpenPopover(oEvent, this);
		},

		onWBVariations: function () {
			const UrlParam = [Util.getPspid(), " ", "variations"].toString();
			const sControl = "evm_call";
			const UrlString = Util.getHostUrl() + UrlParam + ";L_CTRL-LOW=" + sControl;
			sap.m.URLHelper.redirect(UrlString, true);
		},

		onSelectProfile: function (profile) {

			const sTabVariant = profile;
			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/getProfile", {
				method: "GET",
				urlParameters: {
					report: "/NOVECO/EPM_WORKBENCH",
					handle: "VARI",
					variant: sTabVariant
				},
				success: function (oData, response) {
					const sTableId = "idVariationsTable";
					const sColPath = "columns";
					const sMetaData = "NOVECO.UI5_PMWB_SRV.Variations";
					this.byId("idVariationsTable").destroyColumns();
					this.setTableColumns(oData.results, sTableId, sMetaData, sColPath, this.byId(sTableId));
					this.setFreezColumn();
				}.bind(this),
				error: function (oError) { }
			});
		},

		onTreeRowSelected: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_VAR_AND_ISSUES")) {
				return;
			}
			this.fetchData();
		},

		onIconTabBarSelect: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_VAR_AND_ISSUES")) {
				return;
			}
			Util.setGlobalVar("T1-ACTIVETAB", "TAB_VAR_AND_ISSUES", this.getOwnerComponent().getModel("mainModel"));
			this.fetchData();
		},

		fetchData: function (sPhase, oDD) {

			this.dataLoaded = false;

			const oModel = this.getOwnerComponent().getModel("mainModel");

			dynTable.loadTable({
				type: "VARIATIONS"
			}, this.byId("idKPIVariationsTable"), this);

			oModel.read("/VariationsHrdSet", {
				urlParameters: {
					"$expand": "KPI,VariationsGraphPer,Variation"
				},
				success: oData => {

					if (this.dataLoaded) { return; }
					this.dataLoaded = true;

					const KPI_oData = oData.results[0].KPI.results[0];

					const oCommonKPI = [{
						Name: Util.resText("g_text_current_budget_m"),
						Value: KPI_oData.CurrentBudget
					}, {
						Name: Util.resText("g_text_original_estimate_"),
						Value: KPI_oData.OriginalEstimate
					}, {
						Name: Util.resText("g_text_variat_adjust_l"), //'Variations & Adjustments',
						Value: +KPI_oData.VarCostAppr + +KPI_oData.Adjustments
					}];

					const oRevenue = [{
						Name: Util.resText("g_text_plan_revenue_l"), //'Reven Plan Total',
						Value: KPI_oData.RevenueCurrentPlan
					}, {
						Name: Util.resText("g_text_reven_variat_l"), //'Appr.Reven.Variations',
						Value: KPI_oData.VariationRevApproved
					}, {
						Name: Util.resText("g_text_orig_revenue_l"), //'Original Reven.Plan',
						Value: KPI_oData.RevenueOriginalPlan
					}, {
						Name: Util.resText("g_text_var_profit_l"), //'Variation Profit',
						Value: +KPI_oData.VariationRevApproved - (+KPI_oData.VarCostAppr + +KPI_oData.Adjustments)
					}];

					if (Util.revenueFound()) {
						this._oModel.setProperty("/c20", oCommonKPI.concat(oRevenue));
					} else {
						this._oModel.setProperty("/c20", oCommonKPI);
					}

					// update color dataPointStyle
					const palColor = ["#7EA8DE", "#C6DE7F", "#FFE570", "#C4B3EC", "#A9CCC5", "#C7AC89", "#DC8ABC"];
					const rules = this._oModel.oData.c20.map(function (row, index) {
						return {
							dataContext: {
								Name: row.Name
							},
							properties: {
								color: palColor[index]
							},
							displayName: row.Name
						};
					});
					const dataPointStyle = {
						rules: rules
					};
					const oProperty = {
						plotArea: {
							dataPointStyle: dataPointStyle
						},
						legend: {
							visible: false
						}
					};

					this.getView().byId("id10").vizUpdate({
						properties: oProperty
					});

					// Process Table
					this._oModel.setProperty("/c21", structuredClone(oData.results[0].VariationsGraphPer.results));

					this._oModel.oData.c21.forEach(function (row) {
						row.VariationAdjustments = +row.VariationCost + +row.AdjustmentCost;
					});

					const dynData = structuredClone(oData.results[0].VariationsGraphPer.results);

					if (dynData.length > 0) {
						dynData.splice(0, 0, {
							PeriodName: "Current",
							CurrentBudget: dynData[0].OriginalBudget,
							CurrentRevenue: dynData[0].OriginalRevenue
						});
					}

					const rowsTab = {};
					rowsTab[Util.resText("g_text_current_budget_m")] = "CurrentBudget";
					rowsTab[Util.resText("g_text_cost_variat_m")] = "VariationCost";
					rowsTab[Util.resText("g_text_adjustments_m")] = "AdjustmentCost";

					if (Util.revenueFound()) {
						rowsTab[Util.resText("g_text_plan_revenue_l")] = "CurrentRevenue";
						rowsTab[Util.resText("g_text_reven_variat_l")] = "VariationRev";
					}

					const columns = this._oModel.getProperty("/columns");
					const sumRow = oData.results[0].Variation.results.reduce(function (acc, row) {
						columns
							.filter(x => x.DoSum === "X")
							.forEach(function (col) {
								if (acc[col.ColumnName]) { acc[col.ColumnName] = +acc[col.ColumnName] + +row[col.ColumnName]; }
								else { acc[col.ColumnName] = +row[col.ColumnName]; }
							});
						return acc;
					}, {});
					const data = structuredClone(oData.results[0].Variation.results);
					data.push(sumRow);
					this._oModel.setProperty("/rows_var", data);

					const feeds1 = [Util.resText("g_text_current_budget_m"), Util.resText("g_text_variat_adjust_l")];
					if (Util.revenueFound()) {
						feeds1.push(Util.resText("g_text_plan_revenue_l"), Util.resText("g_text_reven_variat_l"));
					}

					const feedValue1 = new sap.viz.ui5.controls.common.feeds.FeedItem({
						"uid": "valueAxis",
						"type": "Measure",
						"values": feeds1
					}),
						feedCategory1 = new sap.viz.ui5.controls.common.feeds.FeedItem({
							"uid": "categoryAxis",
							"type": "Dimension",
							"values": ["Period"]
						});

					const oFeeds1 = [feedValue1, feedCategory1];

					const oDataset = new sap.viz.ui5.data.FlattenedDataset({
						dimensions: [{
							name: "Period",
							value: "{PeriodName}"
						}],
						measures: [{
							name: Util.resText("g_text_current_budget_m"),
							value: "{ path: 'CurrentBudget', formater: '.formatFloat'}"
						}, {
							name: Util.resText("g_text_variat_adjust_l"),
							value: "{ path: 'VariationAdjustments', formater: '.formatFloat'}"
						}, {
							name: Util.resText("g_text_plan_revenue_l"),
							value: "{ path: 'OriginalRevenue', formater: '.formatFloat'}"
						}, {
							name: Util.resText("g_text_reven_variat_l"),
							value: "{ path: 'VariationRev', formater: '.formatFloat'}"
						}],
						data: {
							path: "/c21"
						}
					});

					this.getView().byId("id20").vizUpdate({
						feeds: oFeeds1,
						data: oDataset
					});

					Util.setBusyTabPanel(false);

				},
				error: function () { }
			});

			let oUrlParameters = {
				Action: "VARIATIONS",
				Name: "VARIATIONS",
				Value: "PIE1"
			};

			oModel.callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: oUrlParameters,
				success: function (oData, response) {
					this._oModel.setProperty("/pie1", oData.results);
					Charts.setChart_22Pie(this.getView().byId("id11"), "pie1");
				}.bind(this),
				error: function (oError) { }
			});

			oUrlParameters = {
				Action: "VARIATIONS",
				Name: "VARIATIONS",
				Value: "PIE2"
			};

			oModel.callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: oUrlParameters,
				success: function (oData, response) {
					this._oModel.setProperty("/pie2", oData.results);
					Charts.setChart_22Pie(this.getView().byId("id12"), "pie2");
				}.bind(this),
				error: function (oError) { }
			});
		},

		onPersoButtonPressed: function (oEvent) {
			this._oTPCidVariationsTable.openDialog(persoUtils.get_oTPC_dialog_params());
		},

		onPersoRestore: function () {
			const id = "idVariationsTable";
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

			const oDateFormat = new sap.ui.model.type.Date({
				// pattern: "dd-MM-yy"
			});

			const triggerHyperLink = function (oEvent) {
				const pspid = oEvent.getSource().getBindingContext().getObject().Pspid;
				const qmnum = oEvent.getSource().getBindingContext().getObject().Qmnum;
				const UrlParam = [pspid, qmnum, "variations"].toString();
				const sControl = "evm_call";
				const UrlString = Util.getHostUrl() + UrlParam + ";L_CTRL-LOW=" + sControl;
				sap.m.URLHelper.redirect(UrlString, true);
			};

			const isHyperlink = sName === "Qmnum";

			let textType;
			if (sType.includes("Decimal")) {
				textType = Util.floatType(2);
			} else if (sType.includes("DateTime")) {
				textType = oDateFormat;
			} else {
				textType = new sap.ui.model.type.String();
			}

			return new sap.ui.table.Column(sColId, {
				visible: bVisible,
				grouped: false,
				sorted: false,
				sortProperty: false,
				filterProperty: false,
				width: sColumnWidth,
				autoResizable: true,
				showFilterMenuEntry: false,
				showSortMenuEntry: false,
				label: new sap.m.Label({
					text: sLabel
				}),

				template: isHyperlink ?
					new sap.m.Link({
						text: {
							path: sName,
							type: new sap.ui.model.type.String()
						},
						emphasized: true,
						press: function (oEvent) {
							triggerHyperLink(oEvent);
						}
					}) : new sap.m.Text({
						text: {
							path: sName,
							type: textType
						},
						wrapping: false
					}),
				hAlign: sType.includes("Decimal") ? "End" : "Begin"
			});
		}
	});

});