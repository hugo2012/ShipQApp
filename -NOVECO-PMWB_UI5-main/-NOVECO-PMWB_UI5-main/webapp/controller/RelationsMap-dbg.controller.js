sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"sap/m/ButtonType",
	"com/noveco/pmwb/utils/Util"
], function (Controller, ButtonType, Util) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.RelationsMap", {

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.noveco.pmwb.view.RelationsMap
		 */
		onInit: function () {

			this._oGraph = this.getView().byId("graph");
			const oToolbar = this.getView().byId("graph").getToolbar();

			this.attachEvents();

			// oToolbar.insertContent(new sap.m.ToggleButton("ViewChange", {
			// 	type: ButtonType.Transparent,
			// 	icon: "sap-icon://checklist",
			// 	press: this.reGroup.bind(this)
			// }), 0);

			oToolbar.insertContent(new sap.m.SegmentedButton("idGroupBy", {
				selectionChange: this.reGroup.bind(this),
				selectedKey: "NP",
				items: [new sap.m.SegmentedButtonItem({
					text: "Group By Network",
					key: "NP"
				}),
				new sap.m.SegmentedButtonItem({
					text: "Group By WBS",
					key: "PR"
				})
				]
			}));

			this._oModel = this.getOwnerComponent().getModel("ganttModel");
			this._uiModel = this.getOwnerComponent().getModel("headerModel");

			const oView = this.getView();

			oView.setModel(this._oModel);
			oView.setModel(this._uiModel, "header");

			// this.customButton();

		},

		// customButton: function () {
		// debugger;
		// $.sap.require('sap.ui.thirdparty.jqueryui.jquery-ui-core');
		// $.sap.require('sap.ui.thirdparty.jqueryui.jquery-ui-draggable');

		// sap.ui.define(["sap/m/Button"], function (Button) {
		// 	Button.extend("DraggableButton", {
		// 		renderer: {},
		// 		onAfterRendering: function () {
		// 			if (Button.prototype.onAfterRendering) {
		// 				Button.prototype.onAfterRendering.apply(this, arguments);
		// 			}
		// 			this.$().draggable({
		// 				cancel: false
		// 			});
		// 		}
		// 	});
		// 	return DraggableButton;
		// var oButton = new DraggableButton({
		// 	text: "DragMe"
		// });
		// });

		// },

		reGroup: function (oEvent) {
			console.log("test pressed");
			this.fillAttributes();
			// var oGraph = this.getView().byId("graph");
			this._oGraph.invalidate();
		},

		_onRouteMatched: function (oEvent) {
			// this.onPageNavigation();	
			Util.backEndFunction({
				action: "ROUTING_TARGET",
				name: "",
				value: "RELATIONS_MAP"
			});
			this._uiModel.setProperty("/ui/sideCurrent", "gantt_relations");
			this.fillAttributes();
		},

		fillAttributes: function () {

			const groupType = sap.ui.getCore().byId("idGroupBy").getSelectedKey();

			console.log("fill_relations");
			const groups = [];

			// this._oModel.setProperty("/Relations", this._oModel.getProperty("/Relations").reduce(function (acc, row) {
			// 	row.attributes = [{
			// 		label: "test",
			// 		value: "value test"
			// 	}];
			// 	acc.push(row);
			// 	return acc;
			// },[]));

			this._oModel.setProperty("/map", this._oModel.getProperty("/gantt_rows").reduce(function (acc, row) {

				if (row.Type === "NV") {
					row.attributes = [];
					row.attributes.push({
						label: "Id",
						value: row.ProjId
					});
					row.attributes.push({
						label: "Start Date",
						value: Util.formatDate(row.mainBody[0].StartDate, "dd/MM/yyyy")
					});
					row.attributes.push({
						label: "Finish Date",
						value: Util.formatDate(row.mainBody[0].FinishDate, "dd/MM/yyyy")
					});

					if (row.ActualStartDate) {
						row.attributes.push({
							label: "Actual Start Date",
							value: Util.formatDate(row.mainBody[0].ActualStartDate, "dd/MM/yyyy")
						});
					}

					if (+row.PocActual > 0) {
						row.attributes.push({
							label: "POC Actual",
							value: parseFloat(+row.PocActual).toFixed(1) + "%"
						});
					}
					if (+row.PocPlan > 0) {
						row.attributes.push({
							label: "POC Plan",
							value: +row.PocPlan ? parseFloat(+row.PocPlan).toFixed(1) + "%" : "0.0%"
						});
					}

					const status = function (ActualStartDate, PocActual, Type) {
						const stated = ActualStartDate ? true : false;
						if (stated) {
							return +PocActual >= 100 ? "Good" : "InProgressStatus" + Type;
						} else {
							return +PocActual === 0 ? "Information" : +PocActual >= 100 ? "Good" : "InProgressStatus";
						}
					};

					row.Status = status(row.ActualStartDate, row.PocActual, "Node");

					// NodeId
					// ParentNodeId

					const getWBS = (nv) => {
						const parent = this._oModel.oData.gantt_rows.find(x => x.Id === nv.ParentId);
						if (!parent) { return "-"; }
						if (parent.Type === "PR") { return parent.ProjId; }
						else { return getWBS(parent); }
					};

					if (groupType === "NP") { row.group = row.ProjId.split(" ")[0]; }
					else { row.group = getWBS(row); }

					if (!groups.find(x => x.key === row.group)) {
						const groupTitle = this._oModel.oData.gantt_rows.find(x => x.Type === groupType && x.ProjId === row.group);
						groups.push({
							key: row.group,
							icon: groupType === "NP" ? "sap-icon://extra/NP" : "sap-icon://up",
							title: groupTitle ? groupTitle.Description : "-",
							description: groupTitle ? groupTitle.ProjId : "-",
							status: status(groupTitle.ActualStartDate, groupTitle.PocActual, "Group"),
							attributes: [{
								label: "id:",
								value: groupTitle ? groupTitle.ProjId : "-"
							}, {
								label: "Start Date",
								value: Util.formatDate(groupTitle.mainBody[0].StartDate, "dd/MM/yyyy")
							}, {
								label: "Finish Date",
								value: Util.formatDate(groupTitle.mainBody[0].FinishDate, "dd/MM/yyyy")
							}, {
								label: "POC Actual",
								value: parseFloat(+groupTitle.PocActual_tot).toFixed(1) + "%"
							}, {
								label: "POC Plan",
								value: parseFloat(+groupTitle.PocPlan_tot).toFixed(1) + "%"
							}]
						});
					}

					acc.push(row);
				}
				return acc;
			}.bind(this), []));

			this._oModel.setProperty("/groups", groups);
		},

		onDeleteLink: function (oEvent) {

			const relation = oEvent.getSource().getBindingContext().getObject();

			this.sendChangesNew({
				action: "disconnect",
				fromId: relation.Source,
				toId: relation.Destination,
				type: relation.Relation,
				// AutoReschedule: this._uiModel.oData.ganttSettings.autoReschedule,
				// RemoveGaps: this._uiModel.oData.ganttSettings.resNoGaps
			});

		},

		onDragDrop: function (oEvent) {
			if (this._selected && this._selected.length > 1) {
				this._selected.forEach(function (row) {

					if (row.getId() !== oEvent.getSource().getParent().getId()) {
						this.sendChangesNew({
							action: "connect",
							fromId: row.getBindingContext().getObject().Objnr,
							toId: oEvent.getSource().getBindingContext().getObject().Objnr,
							type: "FinishToStart"
						});

					}
				}.bind(this));
				// this._oModel.setProperty("/Relations",relations);
				console.log("connect");
				this._oGraph.deselect();
			}

		},

		attachEvents: function () {
			const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			oRouter.getRoute("relationsMap").attachPatternMatched(this._onRouteMatched, this);

			this._oGraph.attachSelectionChange(function (oEvent) {
				console.log(oEvent.getParameter("items").length);
				this._selected = this._oGraph.getNodes().reduce(function (acc, row) {
					if (row.getSelected()) { acc.push(row); }
					return acc;
				}, []);
			}.bind(this));

		},

		sendChangesNew: function (changes) {

			// if (!this._uiModel.getProperty("/ctrl/edit")) {
			// 	var msg = Util.resText("ChangeToEditMode");
			// 	Util.showMsg(msg, 'Information');
			// 	return;
			// }

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/actionRelations", {
				method: "GET",
				urlParameters: changes,
				success: function (oData) {
					if (oData.Value) {
						const msg = oData.Value;
						Util.showMsg(msg, "Error");
					}

					Util.setGlobalVar("GCL_SCREEN->LCL_CELEM->DIRTY", "X");

					const oModel = this.getOwnerComponent().getModel("mainModel");

					oModel.read("/ShedRelationsSet", {
						success: ({ results }) => {
							this._oModel.setProperty("/Relations", results);

							//		this._oGraph.invalidate();
						}
					});

				}.bind(this),
				error: function (oError) { }
			});
		}

	});

});