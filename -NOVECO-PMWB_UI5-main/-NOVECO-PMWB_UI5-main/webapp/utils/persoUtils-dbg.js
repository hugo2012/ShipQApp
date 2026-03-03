sap.ui.define([
	
], function () {
	"use strict";

	var oTableVariants;
	var oTableColumns;

	return {

		defaultProfile: function (btn, sVariant, that) {
			if (typeof (btn) !== "object") btn = (that.byId(btn));

			btn.addCustomData(new sap.ui.core.CustomData({
				key: "profile",
				value: sVariant
			}));
		},

		sortColumns: function (col) {

			return col.sort(function (a, b) {
				if (a.Visible === 'X')
					return 1;
				if (b.Visible === 'X')
					return -1;
				return parseFloat(a.ColumnOrder) - parseFloat(b.ColumnOrder);
			});
		},

		PersoService: function (sId, oModel, oData) {

			var oPersoService = {

				changePersoData: function (oBundle) {

					oData = JSON.stringify(oBundle);
					var oDeferred = jQuery.Deferred();
					oDeferred.resolve(oBundle);
					return oDeferred.promise();

				},

				selectProfile: function (profile, param, that) {

					var sTabVariant = profile;
					var model = oModel.actionModel ? oModel.actionModel : oModel;
					var id;
					model.callFunction(
						"/getProfile", {
							method: "GET",
							urlParameters: {
								report: '/NOVECO/EPM_WORKBENCH',
								handle: param.handle,
								variant: sTabVariant
							},
							success: function (oData, response) {
								oModel.oTable.getModel().setProperty('/' + param.colPath, this.sortColumns(oData.results));
								that.setTableColumns(oData.results, param.tabId, param.metaData, param.colPath, that.byId(param.tabId));
								if (that.applyFilter) that.applyFilter(oData.results);
							}.bind(this),
							error: function (oError) {}
						});
				}.bind(this),

				getPersData: function () {
					var oDeferred = jQuery.Deferred();
					var sJSON = oData || "{}";

					var oBundle = JSON.parse(sJSON);
					oDeferred.resolve(oBundle);
					return oDeferred.promise();
				}.bind(this),

				setPersData: function (oBundle) {
					var oDeferred = jQuery.Deferred();
					if (oModel.oTable && oModel.oTable.getFixedColumnCount() > 0) {
						oBundle.fixColCount = oModel.oTable.getFixedColumnCount();
					}

					var sJSON = JSON.stringify(oBundle, null, 4);

					var oUrlParameters = {
						Command: 'PUT',
						Control_id: sId,
						Value: sJSON
					};

					var model = oModel.actionModel ? oModel.actionModel : oModel;
					model.callFunction(
						"/appperso", {
							method: "GET",
							urlParameters: oUrlParameters,
							success: function (oData, response) {

							}.bind(this),
							error: function (oError) {}
						});
					oDeferred.resolve();
					return oDeferred.promise();
				}.bind(this),

				delPersData: function () {
					var oDeferred = jQuery.Deferred();

					oData = '';

					var oUrlParameters = {
						Command: 'DEL',
						Control_id: sId,
						Value: ''
					};
					var model = oModel.actionModel ? oModel.actionModel : oModel;
					model.callFunction(
						"/appperso", {
							method: "GET",
							urlParameters: oUrlParameters,
							success: function (oData, response) {

							}.bind(this),
							error: function (oError) {}
						});

					oDeferred.resolve();
					return oDeferred.promise();
				}.bind(this)
			};

			return oPersoService;
		},

		onOpenPopover: function (oEvent, that, filter) {

			var popId = "popover" + oEvent.getParameter("id").match(/[\w\d]*$/)[0];
			var oButton = oEvent.getSource();
			var popId = '_' + oEvent.getSource().getId().replace(/_/g, "").replace(/-/g, "");
			var customData = oButton.getCustomData().find(x => x.getKey() === 'profile');

			// create popover
			var Fragment = sap.ui.require('sap/ui/core/Fragment');
			var constParam = sap.ui.require('com/noveco/pmwb/utils/constParam');
			if (!that[popId]) {
				Fragment.load({
					id: popId,
					name: "com.noveco.pmwb.view.f.tableProfile",
					controller: that
				}).then(function (oPopover) {

					oPopover.getContent()[0].attachSelect(function (event) {
						
						var sProfile = event.getParameter('listItem').getBindingContext().getObject().Variant; //event.getParameter('listItem').getProperty('title');
						var id = oButton.getParent().data("tableId");
						var perso = that["_oTPC" + id];
						
						var param = constParam.persoHandle.call(that, id);
						perso.getPersoService().selectProfile(sProfile,
							param, that);

						customData.setValue(sProfile);
						that[popId].close();
					}.bind(this));

					that[popId] = oPopover;
					that.getView().addDependent(that[popId]);

					var oListItems = that[popId].getContent()[0];

					if (filter) oListItems.getBinding("items").filter(filter); //apply filter
					if (customData) oListItems.setSelectedItem(oListItems.getItems().find(x => x.getTitle() === customData.getValue())); // highlight default selected profile

					that[popId].openBy(oButton);

				}.bind(that));
			} else {
				if (that[popId].isOpen()) {
					that[popId].close();
				} else {
					that[popId].openBy(oButton);
					if (filter) that[popId].getContent()[0].getBinding("items").filter(filter);
					var oListItems = that[popId].getContent()[0];
					if (customData) oListItems.setSelectedItem(oListItems.getItems().find(x => x.getTitle() === customData.getValue())); // highlight default selected profile
				}
			}
		},

		get_oTPC_dialog_params: function () {
			return {
				contentWidth: '600px'
			};
		},

		setAbapToUiTableSetings: function (sType, oData) {
			switch (sType) {
			case 'columns':
				oTableColumns = oData;
				break;
			case 'variants':
				oData = oData.sort(function (a, b) {
					if (a.Variant < b.Variant) return -1;
					else return 1;
				});
				oTableVariants = oData;
				break;
			}
		},

		getTableVariants: function (sHandle) {
			if (!sHandle)
				return oTableVariants;
			return oTableVariants.filter(function (v) {
				return v.Handle === sHandle;
			});
		},

	};
});