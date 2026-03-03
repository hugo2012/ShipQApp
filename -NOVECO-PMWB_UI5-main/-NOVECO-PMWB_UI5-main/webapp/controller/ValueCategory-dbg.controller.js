sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"sap/ui/model/Filter",
	"com/noveco/pmwb/utils/Charts",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/chartExpendButton",
	"../utils/persoUtils",
	"../utils/constParam"

], function (Controller, Filter, Charts, Util, chartFullScreen, persoUtils, constParam) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.ValueCategory", {

		onInit: function () {
			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().subscribe("ProjectReset", "Open", this.onOpenNew, this);
			sap.ui.getCore().getEventBus().subscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
			// sap.ui.getCore().getEventBus().subscribe("menu", "exportExcel", this.exportTable, this);

			const oView = this.getView();
			const oDataModel = this.getOwnerComponent().getModel("mainModel");
			oDataModel.getMetaModel().loaded().then(function () {
				oView.setModel(oDataModel.getMetaModel(), "meta");
			});

			this._uiModel = this.getOwnerComponent().getModel("headerModel");
			this.getView().setModel(this._uiModel, "header");

			this._oModel = new sap.ui.model.json.JSONModel();
			this.getView().setModel(this._oModel);

			Charts.draw21_portal_periodview(this._oModel, "stacked_column", this.getView().byId("idGraphByValueCategory"));
			Charts.draw22Pie(this._oModel, "pie", this.getView().byId("idGraphVCPie1"));
			Charts.draw22Pie(this._oModel, "pie", this.getView().byId("idGraphVCPie2"));

			// this.byId("idTableValueCategory").setModel(this._oModel);
			this.byId("idTableValueCategory").bindRows({
				path: "/rows",
				parameters: {
					arrayNames: ["nodes"]
				}
			});

			this.byId("idTableValueCategory").expandToLevel(2);

			// chartFullScreen.initExpandButton('idVcChartPanel0', 'htmlControl', 'idVcChartContainer0', this);
			chartFullScreen.initExpandButton("idVcChartPanel1", "htmlControl1", "idVcChartContainer1", this);
			chartFullScreen.initExpandButton("idVcChartPanel2", "htmlControl2", "idVcChartContainer2", this);

		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().unsubscribe("ProjectReset", "Open", this.onOpenNew, this);
			sap.ui.getCore().getEventBus().unsubscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
			// sap.ui.getCore().getEventBus().unsubscribe("menu", "exportExcel", this.exportTable, this);
		},

		onReset: function () {
			const skipList = ["columns"];
			Util.resetModel(this._oModel, skipList);
			// this.fillTable();
		},

		layoutInit: function () {
			const oData = Util.getTableColumns("VAL1");
			if (oData.length === 0) { return; }
			this._oModel.setProperty("/profiles", Util.getTableVariants("VAL1"));
			this.setTableColumns(oData, "idTableValueCategory", "NOVECO.UI5_PMWB_SRV.ValueCategory", "columns", this.byId(
				"idTableValueCategory"));
			Util.setFreezColumn(this.byId("idTableValueCategory"), oData);
			Util.defaultProfile("idVarianTreeTable", oData[0].Variant, this);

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

		onOpenNew: function () {
			this.byId("idGraphType").setSelectedKey(Util.resText("C02")); //"CTC BY VALUE CATEGORY"
			this.byId("idPeriodType").setSelectedKey(Util.resText("C04")); // "AUTOMATIC");
			this.byId("idPieTypeSelect").setSelectedKey(Util.resText("gc_dist_pie_type_val_cat")); // "VALUE CATEGORY");
			this.fetchControls();
		},

		onTreeRowSelected: function (c, e, d) {
			if (!d || !Util.navigationCheck("TAB_VAL_CAT_BY_PER")) {
				return;
			}
			this.fillTable();
		},

		onSelectionChange: function (oEvent) {

			const changeFld = oEvent.getSource().data("FieldName");
			if (changeFld === "GV_PERIOD_FROM_102" || changeFld === "GV_PERIOD_TO_102") { Util.setGlobalVar("GV_PERIOD_LIMITS_SET", "X", null); }
			else { Util.setGlobalVar("GV_PERIOD_LIMITS_SET", " ", null); }

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: {
					Action: "SET_GLOBAL_VAR",
					Name: oEvent.getSource().data("FieldName"),
					Value: oEvent.getSource().getSelectedKey()
				},
				success: function (oData, response) {
					if (changeFld === "GV_DIST_PIE_TYPE") { this.drawPieGraph(); }
					else { this.fetchGraphData(this._oFilter); }

					// if (oEventId === this.byId("idPieTypeSelect").getId()) this.drawPieGraph();
					// else this.fetchGraphData(this._oFilter);
				}.bind(this),
				error: function (oError) { }
			});

		},

		onIconTabBarSelect: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_VAL_CAT_BY_PER")) {
				return;
			}
			Util.setGlobalVar("T1-ACTIVETAB", "TAB_VAL_CAT_BY_PER", this.getOwnerComponent().getModel("mainModel"));
			this.fillTable();
		},

		fetchControls: function () {
			const oModel = this.getOwnerComponent().getModel("mainModel");
			const oFilter = [];
			oFilter.push(new sap.ui.model.Filter("ActiveTab", sap.ui.model.FilterOperator.EQ, "ValCategory"));
			oModel.read("/DropDownsSet", {
				filters: oFilter,
				success: function (oData) {
					// this._oModel.oData['DDSet'] = oData.results;
					this._oModel.setProperty("/DDSet", oData.results);
				}.bind(this)
			});

		},

		fillTable: function () {

			const oModel = this.getOwnerComponent().getModel("mainModel");

			this._oFilter = [];
			//			oFilter.push(new Filter("ProjectId", sap.ui.model.FilterOperator.EQ, Util.getProjectId()));
			this._oFilter.push(new Filter("Objnr", sap.ui.model.FilterOperator.EQ, Util.getObjnr()));

			oModel.read("/ValueCategorySet", {
				filters: this._oFilter,
				success: function (oData) {

					const receivedRows = oData.results.slice();
					this._oModel.setProperty("/pie", oData.results.slice());

					const aColumns = oData.results.length === 0 ? [] : Object.keys(oData.results[0]);

					// Calculate Sum
					const aSum = {};
					aColumns.forEach(function (row) {
						aSum[row] = receivedRows.reduce(function (sum, a) {
							return sum + +a[row];
						}, 0);
						if (isNaN(aSum[row])) { delete aSum[row]; }
					});
					aSum.Acpos = "*";

					// receivedRows.push(aSum);

					const tabGroupBy = ["Acpos"];
					this._oModel.setProperty("/rows", Util.doGroup1(tabGroupBy, receivedRows, this._oModel.oData.columns));
					this.drawPieGraph();

					Util.setBusyTabPanel(false);

				}.bind(this),
				error: function () { }
			});

			this.fetchGraphData(this._oFilter);

		},

		drawPieGraph: function () {

			const oModel = this.getOwnerComponent().getModel("mainModel");

			oModel.read("/ValueCategoryPieSet", {
				success: function (oData) {
					if (!oData.results) {
						return;
					}
					this._oModel.setProperty("/pie", oData.results);
					this.setPie("{Category1}", "{Value1}", "pie", Util.resText("g_text_current_budget_m"), "idGraphVCPie1");
					this.setPie("{Category2}", "{Value2}", "pie", Util.i18nText("g_text_eac_l"), "idGraphVCPie2");
				}.bind(this)
			});

		},

		setPie: function (sDimValue, sMeasValue, sDataPath, sTitle, sViz) {

			const oDimentions = [];
			oDimentions.push({
				name: "Name",
				value: sDimValue
			});

			const oMeasures = [];
			oMeasures.push({
				name: "Value",
				value: sMeasValue
			});

			const data = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: oDimentions,
				measures: oMeasures,
				data: {
					path: "/" + sDataPath
				}
			});

			const properties = {
				title: {
					text: sTitle,
					style: {
						fontSize: "14px"
					}
				},
				plotArea: {
					dataLabel: {
						distance: "1px",
						visible: "true",
						style: {
							fontSize: "10px"
						}
					},
					radius: "0.35"
				}
			};

			this.getView().byId(sViz).vizUpdate({
				data,
				properties,
			});
		},

		fetchGraphData: function (oFilter) {

			const oModel = this.getOwnerComponent().getModel("mainModel");

			oModel.read("/VCGraphPerVCSet", {
				filters: oFilter,
				success: function (oData) {
					if (oData.results.length === 0) {
						this._oModel.setProperty("/c21", []);
						return;
					}
					this.drawGraphs(oData.results.slice());
				}.bind(this)
			});
		},

		drawGraphs: function (myarray) {
			const selectedType = this.byId("idGraphType").getSelectedKey();
			const result = [];
			const feedValues = [];
			const oMeasures = [];

			//			var out_graph_type;
			let groupBY;
			const oFeeds = [];
			let graphType;

			// if (selectedType === Util.resText('C03') || selectedType === Util.resText('C16')) //) RESOURCE
			// 	groupBY = 'ResName';
			// else
			// 	groupBY = 'Acpos';

			switch (selectedType) {
				case Util.resText("C03"): // CTC BY RESOURCE
					graphType = "Ctc";
					groupBY = "ResName";
					break;
				case Util.resText("C16"): // EAC BY RESOURCE
					groupBY = "ResName";
					graphType = "Eac";
					break;
				case Util.resText("C17"): // BUDGET BY RESOURCE
					groupBY = "ResName";
					graphType = "CurrentBudget";
					break;
				case Util.resText("C02"): // CTC BY VALUE CATEGORY
					graphType = "Ctc";
					groupBY = "Acpos";
					break;
				case Util.resText("C14"): // EAC by VALUE CATEGORY
					groupBY = "Acpos";
					graphType = "Eac";
					break;
				case Util.resText("C15"): // BUDGET BY VALUE CATEGORY
					groupBY = "Acpos";
					graphType = "CurrentBudget";
			}

			// if (selectedType.indexOf("CTC") >= 0)
			// 	graphType = 'Ctc';
			// else if (selectedType.indexOf("EAC") >= 0)
			// 	graphType = 'Eac';
			// else
			// 	graphType = 'CurrentBudget';

			//			out_graph_type = "stacked_column";

			// Group Cateories
			const groupedData = myarray.reduce(function (r, a) {
				const ref = a[groupBY]; // name
				a[ref] = a[graphType];
				r[ref] = r[ref] || [];
				r[ref].push(a);
				return r;
			}, Object.create(null));

			delete groupedData.UNDEFINED;
			delete groupedData.REVENUE;
			delete groupedData.REVENUES;
			delete groupedData[""];

			// Create out data
			Object.keys(groupedData).forEach(function (val) {

				const test = [];
				groupedData[val].reduce(function (res, value) {
					if (!res[value.PeriodName]) {
						res[value.PeriodName] = {
							PeriodName: value.PeriodName,
							Value: 0
						};
						res[value.PeriodName][val] = 0;
						test.push(res[value.PeriodName]);
					}
					res[value.PeriodName].Value += +value[graphType];
					res[value.PeriodName][val] += +value[graphType];
					return res;
				}, {});
				test.forEach(x => {
					result.push(x);
				});
				oMeasures.push({
					name: val,
					value: "{" + val + "}"
				});
				feedValues.push(val);
			});

			// Sort by period
			result.sort(function compare(a, b) {
				if (a.Buper < b.Buper) {
					return -1;
				}
				if (a.Posid > b.Buper) {
					return 1;
				}
				return 0;
			});

			const oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Period",
					value: "{PeriodName}"
				}],
				measures: oMeasures,
				data: {
					path: "/c21"
				}
			});

			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": feedValues
			}));
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "categoryAxis",
				"type": "Dimension",
				"values": ["Period"]
			}));

			this._oModel.setProperty("/c21", result);

			this.byId("idGraphByValueCategory").vizUpdate({
				data: oDataset,
				feeds: oFeeds
			});

			// this._oModel.refresh(false);

		},

		onPersoButtonPressed: function (oEvent) {
			const idTable = "idTableValueCategory";
			this["_oTPC" + idTable].openDialog(persoUtils.get_oTPC_dialog_params());
		},

		onPersoRestore: function () {
			// var idTable = "idTableValueCategory";
			// Util.onPersoRestore(this["_oTPC" + idTable]);

			const id = "idTableValueCategory";
			const perso = this["_oTPC" + id];
			const param = constParam.persoHandle.call(this, id);
			perso.getPersoService().delPersData();
			perso.getPersoService().selectProfile(this._oModel.oData[param.colPath].find(x => x.TableName === param.handle).Variant, param,
				this);

		},

		onOpenPopover: function (oEvent) {
			persoUtils.onOpenPopover(oEvent, this);
		},

		onSelectProfile: function (profile) {

			const sTabVariant = profile; //oEvent.getSource().getProperty('title');

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/getProfile", {
				method: "GET",
				urlParameters: {
					report: "/NOVECO/EPM_WORKBENCH",
					handle: "VAL1",
					variant: sTabVariant
				},
				success: function (oData, response) {
					// this.byId('idTableValueCategory').destroyColumns();

					const oColumns = Util.sortColumns(oData.results);
					// this.refreshColumns(oColumns, 'idTableValueCategory', "NOVECO.UI5_PMWB_SRV.ValueCategory", "columns");

					this.setTableColumns(oColumns, "idTableValueCategory", "NOVECO.UI5_PMWB_SRV.ValueCategory", "columns", this.byId(
						"idTableValueCategory"));
					Util.setFreezColumn(this.byId("idTableValueCategory"), oColumns);

				}.bind(this),
				error: function (oError) { }
			});
		},

		columnFactory: function (sId, sHide, oContext, sColId) {

			const sName = oContext.name;
			const sType = oContext.type;
			const sLabel = oContext["sap:label"];
			const bVisible = oContext["sap:visible"] !== "false" && !sHide;
			let iLen = oContext.maxLength;
			let sColumnWidth = "5rem";

			iLen = iLen ? parseInt(iLen, 10) : 10;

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

			const expIndIcon = new sap.ui.core.Icon({
				src: {
					path: sName,
					formatter: function (v) {
						return constParam.statIcon(v).icon;
					}
				},
				color: {
					path: sName,
					formatter: function (v) {
						return constParam.statIcon(v).color;
					}
				},
				width: "15px",
				visible: true
			});

			let hAlign;
			if (sName === "ExceptionIndicator") {
				hAlign = "Center";
			} else if (sType?.includes("Decimal")) {
				hAlign = "End";
			} else {
				hAlign = "Begin";
			}

			return new sap.ui.table.Column(sColId, {
				visible: bVisible,
				grouped: false,
				filterProperty: false,
				showFilterMenuEntry: false,
				showSortMenuEntry: false,
				width: sColumnWidth,
				label: new sap.m.Label({
					text: sLabel
				}),
				template: sName === "ExceptionIndicator" ? expIndIcon :

					new sap.m.Text({
						text: {
							path: sName,
							type: sType.indexOf("Decimal") >= 0 ? Util.floatType() : new sap.ui.model.type.String(),
							formatter: function (v) {
								return +v === 0 ? null : v; // hide 0 values
							}
						}
					}),
				hAlign
			});

		}

	});

});